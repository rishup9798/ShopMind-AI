"""Demo-mode behaviour of all six agents and the approval workflows they feed."""
from conftest import ADDRESS, API


async def approve(client, admin, approval_id, action="approve", **body):
    return await client.post(f"{API}/approvals/{approval_id}/{action}", headers=admin, json=body)


async def last_execution(client, admin, execution_id):
    return (await client.get(f"{API}/agents/executions/{execution_id}", headers=admin)).json()


async def test_workflow_2_content_agent_review_edit_approve(client, admin, new_product):
    product = await new_product()
    run = (await client.post(f"{API}/intelligence/product/{product['id']}", headers=admin)).json()
    assert run["status"] == "completed" and run["mode"] == "demo" and run["model"] is None
    assert "warranty" not in str(run["data"]).lower()  # nothing the record does not say
    # nothing changes before approval
    assert (await client.get(f"{API}/products/{product['id']}")).json()["description"] == "A sturdy test widget."

    record = await last_execution(client, admin, run["execution_id"])
    assert record["status"] == "completed" and record["execution_mode"] == "demo"
    assert record["tokens_used"] is None and record["results"][0]["result_data"]["generation_mode"] == "demo"

    url = f"{API}/approvals/{run['approval_request_id']}"
    assert (await client.put(url, headers=admin, json={"proposed_data": {"price": 1}})).status_code == 422
    edited = await client.put(url, headers=admin, json={"proposed_data": {"description": "Edited by admin."}})
    assert edited.status_code == 200
    assert (await approve(client, admin, run["approval_request_id"])).status_code == 200
    assert (await client.get(f"{API}/products/{product['id']}")).json()["description"] == "Edited by admin."
    assert (await approve(client, admin, run["approval_request_id"])).status_code == 400


async def test_workflow_3_pricing_approve_updates_price_and_audit(client, admin, new_product):
    product = await new_product(price=100, cost=40)
    competitor = (await client.post(f"{API}/competitors", headers=admin, json={"name": "Rival"})).json()
    await client.post(f"{API}/competitors/products", headers=admin, json={
        "competitor_id": competitor["id"], "our_product_id": product["id"], "name": "Rival widget",
        "price": 120, "data_source": "Printed catalogue"})
    run = (await client.post(f"{API}/intelligence/pricing/{product['id']}", headers=admin)).json()
    assert run["data"]["recommended_price"] == 110  # capped at +10%
    assert run["data"]["competitor_sources"][0]["source"] == "Printed catalogue"
    assert (await client.get(f"{API}/products/{product['id']}")).json()["price"] == 100
    assert (await approve(client, admin, run["approval_request_id"], notes="ok")).status_code == 200
    assert (await client.get(f"{API}/products/{product['id']}")).json()["price"] == 110
    log = (await client.get(f"{API}/audit-logs", headers=admin, params={"entity_id": product["id"]})).json()
    entry = next(e for e in log if e["action"] == "approve_price_change")
    assert entry["old_value"] == {"price": 100.0} and entry["new_value"]["price"] == 110.0
    recs = (await client.get(f"{API}/pricing", headers=admin, params={"product_id": product["id"]})).json()
    assert recs[0]["status"] == "approved" and recs[0]["confidence"] is None


async def test_pricing_without_data_holds_and_without_cost_refuses(client, admin, new_product):
    product = await new_product(price=100, cost=40)
    run = (await client.post(f"{API}/intelligence/pricing/{product['id']}", headers=admin)).json()
    assert run["data"]["basis"] == "cost_only" and run["data"]["competitor_sources"] == []
    assert run["data"]["recommended_price"] == 100 and run["approval_request_id"] is None
    no_cost = await new_product(cost=None)
    resp = await client.post(f"{API}/intelligence/pricing/{no_cost['id']}", headers=admin)
    assert resp.status_code == 422


async def test_stale_or_below_cost_price_cannot_be_approved(client, admin, new_product):
    product = await new_product(price=30, cost=40)  # below the margin floor
    run = (await client.post(f"{API}/intelligence/pricing/{product['id']}", headers=admin)).json()
    url = f"{API}/approvals/{run['approval_request_id']}"
    await client.put(url, headers=admin, json={"proposed_data": {"recommended_price": 10}})
    assert (await approve(client, admin, run["approval_request_id"])).status_code == 422
    await client.put(url, headers=admin, json={"proposed_data": {"recommended_price": 50}})
    await client.put(f"{API}/products/{product['id']}", headers=admin, json={"price": 33})
    assert (await approve(client, admin, run["approval_request_id"])).status_code == 409
    # a failed apply must leave the request open, not "approved"
    assert (await client.get(url, headers=admin)).json()["status"] == "pending"
    assert (await approve(client, admin, run["approval_request_id"], "reject")).status_code == 200
    assert (await client.get(f"{API}/products/{product['id']}")).json()["price"] == 33


async def test_request_changes_rules(client, admin, new_product):
    product = await new_product()
    run = (await client.post(f"{API}/intelligence/product/{product['id']}", headers=admin)).json()
    assert (await approve(client, admin, run["approval_request_id"], "request-changes")).status_code == 422
    sent_back = await approve(client, admin, run["approval_request_id"], "request-changes", notes="shorter")
    assert sent_back.json()["status"] == "changes_requested"
    assert (await approve(client, admin, run["approval_request_id"])).status_code == 400
    await approve(client, admin, run["approval_request_id"], "reject")
    assert (await approve(client, admin, run["approval_request_id"], "request-changes",
                          notes="x")).status_code == 400


async def test_workflow_4_review_sentiment_stored_and_readable(client, admin, new_customer, new_product):
    product = await new_product()
    for rating, body in [(5, "Excellent build quality and great design."),
                         (2, "The manual is poor. It should include setup diagrams.")]:
        headers, _ = await new_customer()
        await client.post(f"{API}/reviews", headers=headers,
                          json={"product_id": product["id"], "rating": rating, "body": body})
    run = (await client.post(f"{API}/intelligence/reviews/{product['id']}", headers=admin)).json()
    data = run["data"]
    assert data["review_count"] == 2 and data["sentiment_distribution"] == {
        "positive": 50, "neutral": 0, "negative": 50}
    assert any("Instructions" in t for t in data["negative_themes"])
    assert any("diagrams" in s for s in data["customer_suggestions"])
    stored = (await client.get(f"{API}/intelligence/results", headers=admin,
                               params={"result_type": "customer_sentiment", "product_id": product["id"]})).json()
    assert stored[0]["data"] == data and stored[0]["mode"] == "demo"


async def test_sentiment_without_reviews_invents_nothing(client, admin, new_product):
    product = await new_product()
    run = (await client.post(f"{API}/intelligence/reviews/{product['id']}", headers=admin)).json()
    assert run["mode"] == "rules" and run["data"]["positive_themes"] == [] and run["data"]["review_count"] == 0


async def test_workflow_5_competitor_analysis_uses_only_entered_data(client, admin, new_product):
    product = await new_product(price=100)
    empty = (await client.post(f"{API}/intelligence/competitors/{product['id']}", headers=admin)).json()
    assert empty["data"]["competitors"] == [] and empty["data"]["market_position"] == "No data"
    competitor = (await client.post(f"{API}/competitors", headers=admin, json={"name": "Rival Two"})).json()
    entry = {"competitor_id": competitor["id"], "our_product_id": product["id"], "name": "Their widget",
             "price": 80, "data_source": "Store visit", "url": "https://example.com/w"}
    no_source = {k: v for k, v in entry.items() if k != "data_source"}
    assert (await client.post(f"{API}/competitors/products", headers=admin, json=no_source)).status_code == 422
    assert (await client.post(f"{API}/competitors/products", headers=admin, json=entry)).status_code == 201
    run = (await client.post(f"{API}/intelligence/competitors/{product['id']}", headers=admin)).json()
    [row] = run["data"]["competitors"]
    assert (row["competitor_name"], row["competitor_price"], row["price_difference"]) == ("Rival Two", 80, -20)
    assert row["data_source"] == "Store visit" and row["source_url"] == "https://example.com/w"
    assert run["data"]["market_position"] == "Above market"


async def test_workflow_6_campaign_create_generate_edit_approve(client, admin, new_product):
    product = await new_product()
    campaign = (await client.post(f"{API}/marketing", headers=admin, json={
        "name": "Launch", "objective": "Launch week", "product_id": product["id"]})).json()
    assert campaign["status"] == "draft" and campaign["campaign_copy"] is None
    assert (await client.post(f"{API}/marketing/{campaign['id']}/submit", headers=admin)).status_code == 400
    run = (await client.post(f"{API}/intelligence/marketing", headers=admin,
                             json={"campaign_id": campaign["id"]})).json()
    assert run["campaign_id"] == campaign["id"] and "target_roas" not in run["data"]["success_metrics"]
    edited = (await client.put(f"{API}/marketing/{campaign['id']}", headers=admin,
                               json={"campaign_copy": "Hand edited copy."})).json()
    assert edited["status"] == "pending_approval" and edited["generation_mode"] == "demo"
    assert (await approve(client, admin, run["approval_request_id"])).status_code == 200
    saved = (await client.get(f"{API}/marketing/{campaign['id']}", headers=admin)).json()
    assert saved["status"] == "approved" and saved["campaign_copy"] == "Hand edited copy."
    # editing approved content requires approval again
    again = (await client.put(f"{API}/marketing/{campaign['id']}", headers=admin,
                              json={"campaign_copy": "Changed."})).json()
    assert again["status"] == "draft"
    resubmitted = (await client.post(f"{API}/marketing/{campaign['id']}/submit", headers=admin)).json()
    await approve(client, admin, resubmitted["approval_request_id"], "reject")
    assert (await client.get(f"{API}/marketing/{campaign['id']}", headers=admin)).json()["status"] == "rejected"


async def test_workflow_7_low_stock_reorder_recommendation(client, admin, new_customer, new_product):
    product = await new_product(quantity=12)
    pid = product["id"]
    headers, _ = await new_customer()
    await client.post(f"{API}/orders", headers=headers, json={
        "shipping_address": ADDRESS, "payment_method": "mock_card", "items": [{"product_id": pid, "quantity": 9}]})
    run = (await client.post(f"{API}/intelligence/operations", headers=admin)).json()
    rec = next(r for r in run["data"]["recommendations"] if r["product_id"] == pid)
    assert (rec["available_quantity"], rec["units_sold_30d"], rec["recommended_reorder_quantity"]) == (3, 9, 50)
    assert rec["days_of_cover"] == 10.0
    pending = (await client.get(f"{API}/approvals", headers=admin,
                                params={"type_filter": "reorder", "status_filter": "pending"})).json()
    mine = [a for a in pending if a["related_entity_id"] == pid]
    assert len(mine) == 1
    await client.post(f"{API}/intelligence/operations", headers=admin)  # no duplicate request
    again = (await client.get(f"{API}/approvals", headers=admin, params={"type_filter": "reorder"})).json()
    assert len([a for a in again if a["related_entity_id"] == pid]) == 1
    assert (await approve(client, admin, mine[0]["id"])).status_code == 200
    row = next(r for r in (await client.get(f"{API}/inventory", headers=admin)).json() if r["product_id"] == pid)
    assert (row["incoming_quantity"], row["quantity"]) == (50, 12)  # stock changes on receipt only
    received = await client.post(f"{API}/inventory/{pid}/receive", headers=admin, json={"quantity": 50})
    assert (received.json()["quantity"], received.json()["incoming_quantity"]) == (62, 0)
