"""Tests run against their own freshly migrated and seeded database, never the development one.

Set TEST_DATABASE_URL to run the same suite on PostgreSQL (that database is wiped).
"""
import os
import subprocess
import sys
import tempfile
import uuid
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
os.environ["DATABASE_URL"] = os.environ.get("TEST_DATABASE_URL") or (
    f"sqlite+aiosqlite:///{(Path(tempfile.mkdtemp()) / 'test.db').as_posix()}")
os.environ.update(
    SECRET_KEY="test-secret-key-0123456789-abcdefghijklmnop", ENVIRONMENT="development", DEMO_MODE="true",
    OPENAI_API_KEY="", OPENAI_BASE_URL="", SEED_ADMIN_PASSWORD="admin123", SEED_CUSTOMER_PASSWORD="password123",
    NO_PROXY="127.0.0.1,localhost", no_proxy="127.0.0.1,localhost",
)
subprocess.run([sys.executable, "seed.py", "--reset"], cwd=BACKEND, check=True, stdout=subprocess.DEVNULL)

import pytest  # noqa: E402
from httpx import ASGITransport, AsyncClient  # noqa: E402

from app.main import app  # noqa: E402

API = "/api/v1"
ADDRESS = {"full_name": "Test Buyer", "phone": "555-0100", "address": "1 Test Street",
           "city": "Pune", "state": "MH", "pincode": "411001"}


@pytest.fixture(scope="session")
async def client():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        yield ac


async def _login(client, email, password):
    resp = await client.post(f"{API}/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.text
    return resp.json()["access_token"]


@pytest.fixture(scope="session")
async def admin_token(client):
    return await _login(client, "admin@shopmind.ai", "admin123")


@pytest.fixture(scope="session")
async def customer_token(client):
    return await _login(client, "customer1@test.com", "password123")


@pytest.fixture(scope="session")
def admin(admin_token):
    return {"Authorization": f"Bearer {admin_token}"}


@pytest.fixture
def new_customer(client):
    """Register a brand new customer; returns (headers, response body)."""
    async def make():
        resp = await client.post(f"{API}/auth/register", json={
            "email": f"u{uuid.uuid4().hex[:10]}@example.com", "password": "long-password-1",
            "full_name": "Test Buyer"})
        assert resp.status_code == 201, resp.text
        body = resp.json()
        return {"Authorization": f"Bearer {body['access_token']}"}, body
    return make


@pytest.fixture
def new_product(client, admin):
    async def make(price=50, cost=20, quantity=20, **extra):
        tag = uuid.uuid4().hex[:8]
        resp = await client.post(f"{API}/products", headers=admin, json={
            "name": f"Test Widget {tag}", "sku": f"T-{tag}", "brand": "Acme", "price": price,
            "cost_price": cost, "initial_quantity": quantity, "description": "A sturdy test widget.",
            "specifications": {"Weight": "1kg"}, **extra})
        assert resp.status_code == 201, resp.text
        return resp.json()
    return make
