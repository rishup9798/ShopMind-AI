"""All six agents through the real CrewAI code path, against a local stand-in for the model API.

This proves the wiring (agent, task, tool call, schema parsing, persistence, failure handling).
It does not test any real model. See `test_live_llm` for that, which needs real credentials.
"""
import os

import pytest

from app.core.config import settings
from conftest import API
from fake_llm import FakeLLM

ANSWERS = {
    "product": {"optimized_title": "T", "short_description": "S", "full_description": "From stand-in.",
                "key_features": ["a"], "seo_keywords": ["k"], "meta_title": "m", "meta_description": "d",
                "suggested_tags": ["t"]},
    "pricing": {"recommended_price": 5000, "reasoning": "Stand-in says raise."},
    "sentiment": {"summary": "From stand-in.", "positive_themes": ["x"], "negative_themes": [],
                  "common_complaints": [], "customer_suggestions": [], "improvement_recommendations": []},
    "marketing": {"campaign_name": "N", "campaign_copy": "From stand-in.", "social_caption": "s",
                  "email_subject": "e", "email_body": "b", "suggested_channels": ["Email"]},
    "competitor": {"summary": "From stand-in.", "recommended_action": "None."},
    "operations": {"summary": "From stand-in.", "priorities": ["one"]},
}


@pytest.fixture
def live_mode(monkeypatch):
    def enable(url):
        monkeypatch.setattr(settings, "DEMO_MODE", False)
        monkeypatch.setattr(settings, "OPENAI_API_KEY", "sk-test-not-a-real-key")
        monkeypatch.setattr(settings, "OPENAI_BASE_URL", url)
    return enable


@pytest.fixture
async def ready_product(client, admin, new_customer, new_product):
    """A product with everything each agent needs: cost, a review, a competitor price, low stock."""
    product = await new_product(price=100, cost=40, quantity=2)
    headers, _ = await new_customer()
    await client.post(f"{API}/reviews", headers=headers,
                      json={"product_id": product["id"], "rating": 4, "body": "Nice design."})
    competitor = (await client.post(f"{API}/competitors", headers=admin, json={"name": "R"})).json()
    await client.post(f"{API}/competitors/products", headers=admin, json={
        "competitor_id": competitor["id"], "our_product_id": product["id"], "name": "W", "price": 110,
        "data_source": "Test"})
    return product


def request_for(agent, product_id):
    paths = {"product": f"product/{product_id}", "pricing": f"pricing/{product_id}",
             "sentiment": f"reviews/{product_id}", "competitor": f"competitors/{product_id}",
             "marketing": "marketing", "operations": "operations"}
    return f"{API}/intelligence/{paths[agent]}", ({"product_id": product_id} if agent == "marketing" else None)


@pytest.mark.parametrize("agent", list(ANSWERS))
async def test_agent_runs_through_crewai(agent, client, admin, live_mode, ready_product):
    with FakeLLM(ANSWERS[agent]) as fake:
        live_mode(fake.url)
        url, body = request_for(agent, ready_product["id"])
        resp = await client.post(url, headers=admin, json=body)
    assert resp.status_code == 200, resp.text
    run = resp.json()
    assert run["mode"] == "llm" and run["model"] == settings.LLM_MODEL
    assert run["data"]["generation_mode"] == "llm"
    # the model was offered the agent's tool, called it, and received the database records
    tool_messages = [m for r in fake.requests for m in r["body"]["messages"] if m["role"] == "tool"]
    assert tool_messages and "records" in tool_messages[0]["content"]
    record = (await client.get(f"{API}/agents/executions/{run['execution_id']}", headers=admin)).json()
    assert record["status"] == "completed" and record["execution_mode"] == "llm" and record["tokens_used"] > 0
    assert record["results"][0]["result_data"] == run["data"]
    if agent == "pricing":  # business limits override the model
        assert run["data"]["recommended_price"] == 120


async def test_provider_failure_is_recorded_not_faked(client, admin, live_mode, ready_product):
    with FakeLLM({}, fail=True) as fake:
        live_mode(fake.url)
        resp = await client.post(f"{API}/intelligence/pricing/{ready_product['id']}", headers=admin)
    assert resp.status_code == 502 and "sk-test" not in resp.text
    latest = (await client.get(f"{API}/agents/executions", headers=admin)).json()[0]
    assert latest["status"] == "failed" and latest["execution_mode"] == "llm" and latest["error_message"]
    assert "sk-test" not in latest["error_message"]
    assert (await client.get(f"{API}/pricing", headers=admin,
                             params={"product_id": ready_product["id"]})).json() == []


async def test_output_not_matching_schema_fails(client, admin, live_mode, ready_product):
    with FakeLLM({"unexpected": True}) as fake:
        live_mode(fake.url)
        resp = await client.post(f"{API}/intelligence/product/{ready_product['id']}", headers=admin)
    assert resp.status_code == 502


@pytest.mark.skipif(not os.environ.get("LIVE_OPENAI_API_KEY"), reason="needs a real LIVE_OPENAI_API_KEY")
async def test_live_llm(client, admin, monkeypatch, ready_product):
    monkeypatch.setattr(settings, "DEMO_MODE", False)
    monkeypatch.setattr(settings, "OPENAI_API_KEY", os.environ["LIVE_OPENAI_API_KEY"])
    for agent in ANSWERS:
        url, body = request_for(agent, ready_product["id"])
        resp = await client.post(url, headers=admin, json=body, timeout=180)
        assert resp.status_code == 200 and resp.json()["mode"] == "llm", f"{agent}: {resp.text}"
