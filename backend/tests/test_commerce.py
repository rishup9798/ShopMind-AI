import asyncio
import uuid

from conftest import ADDRESS, API


async def place(client, headers, product_id, quantity=1, method="mock_card", outcome="success", key=None):
    extra = {"Idempotency-Key": key} if key else {}
    return await client.post(f"{API}/orders", headers={**headers, **extra}, json={
        "shipping_address": ADDRESS, "payment_method": method, "simulate_outcome": outcome,
        "items": [{"product_id": product_id, "quantity": quantity}]})


async def stock(client, admin, product_id):
    rows = (await client.get(f"{API}/inventory", headers=admin)).json()
    return next(r for r in rows if r["product_id"] == product_id)


async def test_product_crud(client, admin, new_product):
    product = await new_product()
    assert product["slug"] and isinstance(product["price"], float)
    dupe = await client.post(f"{API}/products", headers=admin,
                             json={"name": "Other", "sku": product["sku"], "price": 1})
    assert dupe.status_code == 409
    bad = await client.post(f"{API}/products", headers=admin, json={"name": "Bad", "sku": "BAD-1", "price": -1})
    assert bad.status_code == 422
    updated = await client.put(f"{API}/products/{product['id']}", headers=admin, json={"price": 60, "brand": "New"})
    assert updated.status_code == 200 and updated.json()["price"] == 60
    log = (await client.get(f"{API}/audit-logs", headers=admin, params={"entity_id": product["id"]})).json()
    assert any(e["action"] == "manual_price_change" and e["new_value"] == {"price": 60.0} for e in log)
    assert (await client.delete(f"{API}/products/{product['id']}", headers=admin)).status_code == 204
    assert (await client.get(f"{API}/products/{product['id']}")).status_code == 404


async def test_product_search_and_seeded_images(client, new_product):
    product = await new_product(image_url="https://example.com/a.jpg")
    found = (await client.get(f"{API}/products", params={"search": product["sku"]})).json()
    assert [p["id"] for p in found["items"]] == [product["id"]]
    for item in (await client.get(f"{API}/products?limit=100")).json()["items"]:
        for image in item["images"]:
            assert image["url"].startswith("https://")


async def test_cart(client, new_customer, new_product):
    headers, _ = await new_customer()
    product = await new_product(quantity=5)
    pid = product["id"]
    added = await client.post(f"{API}/cart/items", headers=headers, json={"product_id": pid, "quantity": 2})
    assert added.status_code == 201 and added.json()["total_items"] == 2 and added.json()["total_price"] == 100
    again = await client.post(f"{API}/cart/items", headers=headers, json={"product_id": pid, "quantity": 1})
    assert again.json()["total_items"] == 3  # response reflects the new quantity, not a stale one
    too_many = await client.post(f"{API}/cart/items", headers=headers, json={"product_id": pid, "quantity": 3})
    assert too_many.status_code == 400
    assert (await client.post(f"{API}/cart/items", headers=headers,
                              json={"product_id": pid, "quantity": -5})).status_code == 422
    changed = await client.put(f"{API}/cart/items/{pid}", headers=headers, json={"quantity": 1})
    assert changed.json()["total_items"] == 1
    removed = await client.delete(f"{API}/cart/items/{pid}", headers=headers)
    assert removed.json()["items"] == []


async def test_workflow_1_register_shop_order_visible_to_admin(client, admin, new_customer, new_product):
    product = await new_product(price=60, quantity=10)
    headers, body = await new_customer()
    login = await client.post(f"{API}/auth/login", json={"email": body["user"]["email"],
                                                         "password": "long-password-1"})
    assert login.status_code == 200
    await client.post(f"{API}/cart/items", headers=headers, json={"product_id": product["id"], "quantity": 2})
    resp = await client.post(f"{API}/orders", headers=headers,
                             json={"shipping_address": ADDRESS, "payment_method": "mock_card"})
    assert resp.status_code == 201, resp.text
    order = resp.json()
    assert (order["status"], order["payment_status"]) == ("processing", "paid")
    assert (order["subtotal"], order["tax_amount"], order["shipping_amount"], order["total"]) == (120, 9.6, 0, 129.6)
    assert order["payment"]["transaction_id"].startswith("SIM-")
    assert (await client.get(f"{API}/cart", headers=headers)).json()["items"] == []
    admin_view = (await client.get(f"{API}/orders", headers=admin, params={"limit": 200})).json()["items"]
    assert any(o["id"] == order["id"] and o["customer_email"] == body["user"]["email"] for o in admin_view)
    assert (await stock(client, admin, product["id"]))["available_quantity"] == 8
    notes = (await client.get(f"{API}/notifications", headers=headers)).json()
    assert any(n["related_entity_id"] == order["id"] for n in notes)


async def test_payment_failure_keeps_cart_and_stock_then_retry(client, admin, new_customer, new_product):
    product = await new_product(quantity=3)
    headers, _ = await new_customer()
    await client.post(f"{API}/cart/items", headers=headers, json={"product_id": product["id"], "quantity": 2})
    failed = (await place(client, headers, product["id"], 2, outcome="failure")).json()
    assert (failed["status"], failed["payment_status"]) == ("payment_failed", "failed")
    assert failed["payment"]["status"] == "failed"
    assert (await stock(client, admin, product["id"]))["reserved_quantity"] == 0
    assert (await client.get(f"{API}/cart", headers=headers)).json()["total_items"] == 2

    paid = await client.post(f"{API}/orders/{failed['id']}/pay", headers=headers, json={})
    assert paid.status_code == 200
    assert (paid.json()["status"], paid.json()["payment"]["status"]) == ("processing", "paid")
    assert (await stock(client, admin, product["id"]))["reserved_quantity"] == 2
    assert (await client.get(f"{API}/cart", headers=headers)).json()["items"] == []
    assert (await client.post(f"{API}/orders/{failed['id']}/pay", headers=headers, json={})).status_code == 409


async def test_duplicate_submission_creates_one_order(client, admin, new_customer, new_product):
    product = await new_product(quantity=10)
    headers, _ = await new_customer()
    key = uuid.uuid4().hex
    first = await place(client, headers, product["id"], key=key)
    second = await place(client, headers, product["id"], key=key)
    assert (first.status_code, second.status_code) == (201, 200)
    assert first.json()["id"] == second.json()["id"]
    parallel_key = uuid.uuid4().hex
    results = await asyncio.gather(*[place(client, headers, product["id"], key=parallel_key) for _ in range(4)])
    assert {r.status_code for r in results} <= {200, 201}, [r.text for r in results]
    assert len({r.json()["id"] for r in results}) == 1
    assert (await client.get(f"{API}/orders", headers=headers)).json()["total"] == 2
    assert (await stock(client, admin, product["id"]))["reserved_quantity"] == 2


async def test_concurrent_buyers_cannot_oversell(client, admin, new_customer, new_product):
    product = await new_product(quantity=1)
    buyers = [(await new_customer())[0] for _ in range(4)]
    results = await asyncio.gather(*[place(client, h, product["id"]) for h in buyers])
    assert sorted(r.status_code for r in results) == [201, 400, 400, 400], [r.text for r in results]
    assert (await stock(client, admin, product["id"]))["available_quantity"] == 0


async def test_customers_cannot_touch_each_others_data(client, new_customer, new_product):
    product = await new_product()
    owner, _ = await new_customer()
    other, _ = await new_customer()
    order = (await place(client, owner, product["id"])).json()
    assert (await client.get(f"{API}/orders/{order['id']}", headers=other)).status_code == 403
    assert (await client.put(f"{API}/orders/{order['id']}/cancel", headers=other)).status_code == 403
    assert (await client.post(f"{API}/orders/{order['id']}/pay", headers=other, json={})).status_code == 403
    assert (await client.put(f"{API}/orders/{order['id']}/status", headers=owner,
                             json={"status": "shipped"})).status_code == 403
    listed = await client.get(f"{API}/orders", headers=other, params={"user_id": order["user_id"]})
    assert listed.json()["total"] == 0
    note = (await client.get(f"{API}/notifications", headers=owner)).json()[0]
    assert (await client.put(f"{API}/notifications/{note['id']}/read", headers=other)).status_code == 404


async def test_order_status_cancel_and_stock(client, admin, new_customer, new_product):
    product = await new_product(quantity=10)
    headers, _ = await new_customer()
    order = (await place(client, headers, product["id"], 2, method="cod")).json()
    assert (order["status"], order["payment_status"]) == ("pending", "pending")
    url = f"{API}/orders/{order['id']}"
    assert (await client.put(f"{url}/status", headers=admin, json={"status": "delivered"})).status_code == 400
    for status in ("processing", "shipped", "delivered"):
        resp = await client.put(f"{url}/status", headers=admin, json={"status": status})
        assert resp.status_code == 200, resp.text
    assert resp.json()["payment_status"] == "paid"
    row = await stock(client, admin, product["id"])
    assert (row["quantity"], row["reserved_quantity"]) == (8, 0)
    assert (await client.put(f"{url}/cancel", headers=headers)).status_code == 400

    second = (await place(client, headers, product["id"], 3)).json()
    cancelled = (await client.put(f"{API}/orders/{second['id']}/cancel", headers=headers)).json()
    assert (cancelled["status"], cancelled["payment_status"]) == ("cancelled", "refunded")
    assert (await stock(client, admin, product["id"]))["reserved_quantity"] == 0


async def test_order_validation(client, new_customer, new_product):
    headers, _ = await new_customer()
    product = await new_product(quantity=2)
    assert (await place(client, headers, product["id"], 0)).status_code == 422
    assert (await place(client, headers, product["id"], 3)).status_code == 400
    assert (await place(client, headers, product["id"], method="real_card")).status_code == 422
    empty = await client.post(f"{API}/orders", headers=headers, json={"shipping_address": ADDRESS})
    assert empty.status_code == 400


async def test_reviews(client, new_customer, new_product):
    headers, _ = await new_customer()
    product = await new_product()
    payload = {"product_id": product["id"], "rating": 4, "title": "Good", "body": "Solid build quality."}
    assert (await client.post(f"{API}/reviews", headers=headers, json=payload)).status_code == 201
    assert (await client.post(f"{API}/reviews", headers=headers, json=payload)).status_code == 400
    assert (await client.post(f"{API}/reviews", headers=headers, json={**payload, "rating": 9})).status_code == 422
    listed = (await client.get(f"{API}/reviews", params={"product_id": product["id"]})).json()
    assert listed["total"] == 1 and listed["items"][0]["is_verified_purchase"] is False
    assert (await client.get(f"{API}/products/{product['id']}")).json()["rating"] == 4


async def test_inventory_rules(client, admin, new_customer, new_product):
    product = await new_product(quantity=5)
    headers, _ = await new_customer()
    await place(client, headers, product["id"], 2)
    url = f"{API}/inventory/{product['id']}"
    assert (await client.put(url, headers=admin, json={"quantity": 1})).status_code == 400
    assert (await client.put(url, headers=admin, json={"quantity": -1})).status_code == 422
    assert (await client.put(url, headers=admin, json={"quantity": 30, "reorder_point": 5})).json()[
        "available_quantity"] == 28
    assert (await client.post(f"{url}/receive", headers=admin, json={"quantity": 4})).json()["quantity"] == 34


async def test_wishlist(client, new_customer, new_product):
    headers, _ = await new_customer()
    product = await new_product()
    added = await client.post(f"{API}/wishlist/items", headers=headers, json={"product_id": product["id"]})
    assert len(added.json()["items"]) == 1
    assert (await client.delete(f"{API}/wishlist/items/{product['id']}", headers=headers)).json()["items"] == []
