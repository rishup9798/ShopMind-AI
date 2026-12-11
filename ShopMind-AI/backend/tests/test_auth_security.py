from datetime import datetime, timedelta, timezone

import pytest
import jwt

from app.core.config import Settings, _resolve_secret, settings
from conftest import API


async def test_register_validates_input_and_never_grants_admin(client):
    short = await client.post(f"{API}/auth/register", json={"email": "a@example.com", "password": "short"})
    assert short.status_code == 422 and "password" in short.json()["detail"]
    sneaky = await client.post(f"{API}/auth/register", json={
        "email": "sneaky@example.com", "password": "long-password-1", "role": "admin"})
    assert sneaky.status_code == 201 and sneaky.json()["user"]["role"] == "customer"
    duplicate = await client.post(f"{API}/auth/register", json={
        "email": "SNEAKY@example.com", "password": "long-password-1"})
    assert duplicate.status_code == 400


async def test_password_is_hashed(client, new_customer):
    from sqlalchemy import select
    from app.core.database import AsyncSessionLocal
    from app.models.user import User

    _, body = await new_customer()
    async with AsyncSessionLocal() as db:
        user = (await db.execute(select(User).where(User.email == body["user"]["email"]))).scalar_one()
    assert user.hashed_password.startswith("$2") and "long-password-1" not in user.hashed_password
    assert "hashed_password" not in body["user"]


async def test_refresh_logout_and_revocation(client, new_customer):
    headers, body = await new_customer()
    refreshed = await client.post(f"{API}/auth/refresh", json={"refresh_token": body["refresh_token"]})
    assert refreshed.status_code == 200
    # An access token is not a refresh token, and the other way round
    assert (await client.post(f"{API}/auth/refresh",
                              json={"refresh_token": body["access_token"]})).status_code == 401
    assert (await client.get(f"{API}/auth/me",
                             headers={"Authorization": f"Bearer {body['refresh_token']}"})).status_code == 401
    assert (await client.post(f"{API}/auth/logout", headers=headers)).status_code == 204
    assert (await client.get(f"{API}/auth/me", headers=headers)).status_code == 401
    assert (await client.post(f"{API}/auth/refresh",
                              json={"refresh_token": body["refresh_token"]})).status_code == 401


async def test_expired_and_forged_tokens_are_rejected(client, new_customer):
    _, body = await new_customer()
    base = {"sub": body["user"]["id"], "ver": 0, "type": "access"}
    expired = jwt.encode({**base, "exp": datetime.now(timezone.utc) - timedelta(minutes=1)},
                         settings.SECRET_KEY, algorithm="HS256")
    forged = jwt.encode({**base, "exp": datetime.now(timezone.utc) + timedelta(minutes=5)},
                        "shopmind-super-secure-dev-secret-key-at-least-32-chars-long", algorithm="HS256")
    for token in (expired, forged, "not-a-token"):
        resp = await client.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert resp.status_code == 401


@pytest.mark.parametrize("method,path", [
    ("get", "/analytics/overview"), ("get", "/inventory"), ("get", "/customers"), ("get", "/approvals"),
    ("get", "/audit-logs"), ("get", "/agents/executions"), ("get", "/pricing"), ("get", "/competitors"),
    ("get", "/marketing"), ("post", "/intelligence/operations"), ("get", "/intelligence/results?result_type=x"),
])
async def test_admin_routes_are_protected(client, new_customer, method, path):
    headers, _ = await new_customer()
    assert (await getattr(client, method)(API + path)).status_code == 401
    assert (await getattr(client, method)(API + path, headers=headers)).status_code == 403


async def test_cost_price_is_hidden_from_shoppers(client, new_product, admin):
    product = await new_product()
    assert "cost_price" not in (await client.get(f"{API}/products/{product['id']}")).json()
    assert (await client.get(f"{API}/products/{product['id']}/admin", headers=admin)).json()["cost_price"] == 20


async def test_cors_does_not_allow_unknown_origins(client):
    resp = await client.options(f"{API}/products", headers={
        "Origin": "https://evil.example.com", "Access-Control-Request-Method": "GET"})
    assert "access-control-allow-origin" not in resp.headers


async def test_search_input_is_not_interpreted(client):
    for term in ("' OR 1=1 --", "%", "_"):
        resp = await client.get(f"{API}/products", params={"search": term})
        assert resp.status_code == 200
    assert (await client.get(f"{API}/products", params={"search": "' OR 1=1 --"})).json()["total"] == 0


def test_production_refuses_missing_secret():
    with pytest.raises(RuntimeError):
        _resolve_secret(Settings(ENVIRONMENT="production", SECRET_KEY=""))


def test_unsigned_and_wrong_algorithm_tokens_are_rejected():
    import base64, json
    from app.core.security import decode_token

    def b64(data: dict) -> str:
        return base64.urlsafe_b64encode(json.dumps(data).encode()).rstrip(b"=").decode()

    claims = {"sub": "00000000-0000-0000-0000-000000000000", "type": "access", "ver": 0, "exp": 4102444800}
    unsigned = f"{b64({'alg': 'none', 'typ': 'JWT'})}.{b64(claims)}."
    for token in (unsigned, jwt.encode(claims, "x" * 40, algorithm="HS512")):
        try:
            decode_token(token)
        except ValueError:
            continue
        raise AssertionError("token should have been rejected")
