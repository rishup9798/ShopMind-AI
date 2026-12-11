import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_health_check(client: AsyncClient):
    resp = await client.get("/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "online"
    assert data["platform"] == "ShopMind AI"


@pytest.mark.asyncio
async def test_auth_login_success(client: AsyncClient):
    resp = await client.post("/api/v1/auth/login", json={
        "email": "admin@shopmind.ai",
        "password": "admin123"
    })
    assert resp.status_code == 200
    data = resp.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"


@pytest.mark.asyncio
async def test_auth_login_invalid_password(client: AsyncClient):
    resp = await client.post("/api/v1/auth/login", json={
        "email": "admin@shopmind.ai",
        "password": "wrongpassword"
    })
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_get_current_user_profile(client: AsyncClient, admin_token: str):
    headers = {"Authorization": f"Bearer {admin_token}"}
    resp = await client.get("/api/v1/auth/me", headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["email"] == "admin@shopmind.ai"
    assert data["role"] == "admin"


@pytest.mark.asyncio
async def test_list_products_public(client: AsyncClient):
    resp = await client.get("/api/v1/products?limit=10")
    assert resp.status_code == 200
    data = resp.json()
    assert "items" in data or isinstance(data, list)
    items = data["items"] if "items" in data else data
    assert len(items) > 0


@pytest.mark.asyncio
async def test_list_categories(client: AsyncClient):
    resp = await client.get("/api/v1/categories")
    assert resp.status_code == 200
    cats = resp.json()
    assert len(cats) >= 5


@pytest.mark.asyncio
async def test_admin_analytics_overview(client: AsyncClient, admin_token: str):
    headers = {"Authorization": f"Bearer {admin_token}"}
    resp = await client.get("/api/v1/analytics/overview", headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["total_revenue"] > 0
    assert data["total_orders"] > 0
    assert len(data["revenue_trend"]) == 30
    assert len(data["top_products"]) > 0


@pytest.mark.asyncio
async def test_list_approvals(client: AsyncClient, admin_token: str):
    headers = {"Authorization": f"Bearer {admin_token}"}
    resp = await client.get("/api/v1/approvals", headers=headers)
    assert resp.status_code == 200
    approvals = resp.json()
    assert len(approvals) >= 1
