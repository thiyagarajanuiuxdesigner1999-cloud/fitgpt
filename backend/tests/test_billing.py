import time
from datetime import datetime, timezone

from tests.test_api import PROFILE, register

HOOK = "/api/billing/revenuecat-webhook"
AUTH = {"Authorization": "Bearer rc-test-secret"}


def me_id(client, h):
    return client.get("/api/auth/me", headers=h).json()["id"]


def chat(client, h):
    return client.post("/api/chat", json={"messages": [{"role": "user", "content": "hi"}]}, headers=h)


def test_free_chat_limit_then_402(client):
    h = register(client, "free@example.com")
    for _ in range(5):
        assert chat(client, h).status_code == 200
    r = chat(client, h)
    assert r.status_code == 402
    assert r.json()["detail"]["code"] == "limit_reached"
    status = client.get("/api/billing/status", headers=h).json()
    assert status["plan"] == "free" and status["usage"]["chat"]["used"] == 5


def test_free_plan_limit_is_weekly(client):
    h = register(client, "plans@example.com")
    assert client.post("/api/plan", json={"profile": PROFILE}, headers=h).status_code == 201
    assert client.post("/api/plan", json={"profile": PROFILE}, headers=h).status_code == 402


def test_webhook_requires_secret(client):
    assert client.post(HOOK, json={"event": {}}).status_code == 401
    assert client.post(HOOK, json={"event": {}}, headers={"Authorization": "Bearer wrong"}).status_code == 401


def test_purchase_unlocks_pro_and_expiry_revokes(client):
    h = register(client, "pro@example.com")
    uid = me_id(client, h)
    for _ in range(5):
        chat(client, h)
    assert chat(client, h).status_code == 402

    future_ms = int((time.time() + 30 * 86400) * 1000)
    ev = {"event": {"type": "INITIAL_PURCHASE", "app_user_id": str(uid), "product_id": "fitgpt_pro_yearly", "store": "PLAY_STORE", "expiration_at_ms": future_ms}}
    assert client.post(HOOK, json=ev, headers=AUTH).status_code == 200
    status = client.get("/api/billing/status", headers=h).json()
    assert status["plan"] == "pro" and status["usage"] is None
    assert chat(client, h).status_code == 200  # unlimited now

    client.post(HOOK, json={"event": {"type": "CANCELLATION", "app_user_id": str(uid)}}, headers=AUTH)
    assert client.get("/api/billing/status", headers=h).json()["plan"] == "pro"  # keeps access until expiry

    client.post(HOOK, json={"event": {"type": "EXPIRATION", "app_user_id": str(uid)}}, headers=AUTH)
    assert client.get("/api/billing/status", headers=h).json()["plan"] == "free"


def test_unknown_user_is_ignored(client):
    r = client.post(HOOK, json={"event": {"type": "RENEWAL", "app_user_id": "$RCAnonymousID:abc", "expiration_at_ms": 1}}, headers=AUTH)
    assert r.status_code == 200 and r.json()["result"].startswith("ignored")
