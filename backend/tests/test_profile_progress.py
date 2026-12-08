from app.fitness import navy_body_fat
from tests.test_api import PROFILE, register


def test_navy_body_fat():
    male = navy_body_fat("male", 175, 86, 39)
    assert 15 < male < 22
    assert navy_body_fat("female", 165, 75, 33, 98) and 20 < navy_body_fat("female", 165, 75, 33, 98) < 35
    assert navy_body_fat("female", 165, 75, 33) is None  # needs hips
    assert navy_body_fat("male", 175, None, 39) is None
    assert navy_body_fat("male", 175, 30, 39) is None


def test_measurements_upsert_and_body_fat(client):
    h = register(client, "measure@example.com")
    client.put("/api/profile", json={**PROFILE, "sex": "male", "height_cm": 175, "target_weight_kg": 70}, headers=h)
    r = client.post("/api/measurements", json={"day": "2026-12-01", "waist_cm": 86, "neck_cm": 39, "chest_cm": 104}, headers=h)
    assert r.status_code == 200 and 15 < r.json()["body_fat_pct"] < 22
    client.post("/api/measurements", json={"day": "2026-12-01", "waist_cm": 85, "neck_cm": 39}, headers=h)
    rows = client.get("/api/measurements", headers=h).json()
    assert len(rows) == 1 and rows[0]["waist_cm"] == 85 and rows[0]["chest_cm"] is None
    assert client.post("/api/measurements", json={"day": "2026-12-02"}, headers=h).status_code == 422
    other = register(client, "measure2@example.com")
    assert client.delete(f"/api/measurements/{rows[0]['id']}", headers=other).status_code == 404
    assert client.get("/api/auth/me", headers=h).json()["profile"]["target_weight_kg"] == 70


def test_update_name_and_change_password(client):
    h = register(client, "rename@example.com")
    assert client.put("/api/auth/me", json={"name": "  Thiyagu "}, headers=h).json()["name"] == "Thiyagu"
    assert client.post("/api/auth/change-password", json={"current_password": "wrong-pass", "new_password": "newpass123"}, headers=h).status_code == 400
    assert client.post("/api/auth/change-password", json={"current_password": "password123", "new_password": "short"}, headers=h).status_code == 422
    assert client.post("/api/auth/change-password", json={"current_password": "password123", "new_password": "newpass123"}, headers=h).status_code == 204
    assert client.post("/api/auth/login", json={"email": "rename@example.com", "password": "newpass123"}).status_code == 200
    assert client.post("/api/auth/login", json={"email": "rename@example.com", "password": "password123"}).status_code == 401


def test_export_my_data(client):
    h = register(client, "export@example.com")
    client.put("/api/profile", json={**PROFILE, "sex": "male", "height_cm": 175}, headers=h)
    client.post("/api/measurements", json={"day": "2026-12-01", "waist_cm": 86, "neck_cm": 39}, headers=h)
    client.post("/api/progress", json={"day": "2026-12-01", "weight_kg": 80}, headers=h)
    other = register(client, "export2@example.com")
    client.post("/api/measurements", json={"day": "2026-12-01", "waist_cm": 90}, headers=other)
    r = client.get("/api/auth/export", headers=h)
    assert r.status_code == 200 and "attachment" in r.headers["content-disposition"]
    data = r.json()
    assert data["account"]["email"] == "export@example.com"
    assert data["profile"]["height_cm"] == 175
    assert len(data["measurements"]) == 1 and data["measurements"][0]["waist_cm"] == 86
    assert data["measurements"][0]["day"] == "2026-12-01" and "user_id" not in data["measurements"][0]
    assert len(data["weights"]) == 1
    assert "password_hash" not in r.text
    assert client.get("/api/auth/export").status_code == 401


def test_feedback_and_language(client):
    h = register(client, "help@example.com")
    assert client.post("/api/feedback", json={"kind": "problem", "message": "The timer froze on set 3"}, headers=h).status_code == 201
    assert client.post("/api/feedback", json={"message": "hi"}, headers=h).status_code == 422
    assert client.post("/api/feedback", json={"message": "no account here"}).status_code == 401
    assert client.get("/api/auth/export", headers=h).json()["support_messages"][0]["kind"] == "problem"
    r = client.post("/api/chat", json={"messages": [{"role": "user", "content": "hello"}], "language": "Tamil"}, headers=h)
    assert r.status_code == 200
    assert client.post("/api/chat", json={"messages": [{"role": "user", "content": "hello"}], "language": "Klingon"}, headers=h).status_code == 422
