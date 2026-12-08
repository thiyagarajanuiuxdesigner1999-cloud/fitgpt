PROFILE = {"age": 28, "sex": "female", "height_cm": 165, "weight_kg": 60, "activity": "light", "goal": "lose"}


def register(client, email="asha@example.com"):
    r = client.post("/api/auth/register", json={"name": "Asha", "email": email, "password": "password123"})
    assert r.status_code == 201, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def test_health_and_metrics(client):
    assert client.get("/api/health").json()["mode"] == "demo"
    r = client.post("/api/metrics", json=PROFILE)
    assert r.status_code == 200 and r.json()["bmi"] == 22.0


def test_auth_flow(client):
    headers = register(client)
    assert client.post("/api/auth/register", json={"name": "A", "email": "asha@example.com", "password": "password123"}).status_code == 409
    assert client.post("/api/auth/login", json={"email": "ASHA@example.com", "password": "nope"}).status_code == 401
    assert client.post("/api/auth/login", json={"email": "ASHA@example.com", "password": "password123"}).status_code == 200
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/auth/me", headers={"Authorization": "Bearer junk"}).status_code == 401

    r = client.put("/api/profile", json=PROFILE, headers=headers)
    assert r.json()["profile"]["goal"] == "lose"
    assert client.get("/api/auth/me", headers=headers).json()["profile"]["weight_kg"] == 60


def test_chat_saves_history(client):
    headers = register(client, "chat@example.com")
    r = client.post("/api/chat", json={"messages": [{"role": "user", "content": "Hi coach"}]}, headers=headers)
    assert r.status_code == 200 and "Hi coach" in r.text
    hist = client.get("/api/history", headers=headers).json()
    assert [m["role"] for m in hist] == ["user", "assistant"]
    assert client.delete("/api/history", headers=headers).status_code == 204
    assert client.get("/api/history", headers=headers).json() == []


def test_plans_are_private(client):
    a = register(client, "a@example.com")
    b = register(client, "b@example.com")
    r = client.post("/api/plan", json={"profile": PROFILE, "days_per_week": 3}, headers=a)
    assert r.status_code == 201
    plan_id = r.json()["id"]
    assert len(r.json()["plan"]["days"]) == 3
    assert len(client.get("/api/plans", headers=a).json()) == 1
    assert client.get("/api/plans", headers=b).json() == []
    assert client.delete(f"/api/plans/{plan_id}", headers=b).status_code == 404
    assert client.delete(f"/api/plans/{plan_id}", headers=a).status_code == 204


def test_weight_progress(client):
    a = register(client, "w@example.com")
    b = register(client, "w2@example.com")
    first = client.post("/api/progress", json={"day": "2026-12-01", "weight_kg": 72.5}, headers=a).json()
    client.post("/api/progress", json={"day": "2026-12-08", "weight_kg": 71.8}, headers=a)
    # same day again updates instead of duplicating
    again = client.post("/api/progress", json={"day": "2026-12-01", "weight_kg": 72.0}, headers=a).json()
    assert again["id"] == first["id"]
    rows = client.get("/api/progress", headers=a).json()
    assert [r["weight_kg"] for r in rows] == [72.0, 71.8]
    assert client.get("/api/progress", headers=b).json() == []
    assert client.post("/api/progress", json={"day": "2026-12-02", "weight_kg": 5}, headers=a).status_code == 422
    assert client.delete(f"/api/progress/{first['id']}", headers=b).status_code == 404
    assert client.delete(f"/api/progress/{first['id']}", headers=a).status_code == 204


def test_security_headers(client):
    r = client.get("/api/health")
    assert r.headers["x-content-type-options"] == "nosniff"
    assert r.headers["x-frame-options"] == "DENY"


def test_database_url_normalised():
    from app.database import normalise_url
    assert normalise_url("postgres://u:p@h/db") == "postgresql+psycopg://u:p@h/db"
    assert normalise_url("sqlite:///./x.db") == "sqlite:///./x.db"


def test_delete_account_removes_everything(client):
    h = register(client, "gone@example.com")
    client.post("/api/progress", json={"day": "2026-12-01", "weight_kg": 70}, headers=h)
    client.post("/api/plan", json={"profile": PROFILE}, headers=h)
    assert client.post("/api/auth/delete-account", json={"password": "wrong"}, headers=h).status_code == 403
    assert client.post("/api/auth/delete-account", json={"password": "password123"}, headers=h).status_code == 204
    assert client.get("/api/auth/me", headers=h).status_code == 401
    assert client.post("/api/auth/login", json={"email": "gone@example.com", "password": "password123"}).status_code == 401
    # email can be reused after deletion
    register(client, "gone@example.com")


def test_mobile_cors(client):
    r = client.options("/api/health", headers={"Origin": "capacitor://localhost", "Access-Control-Request-Method": "GET"})
    assert r.headers.get("access-control-allow-origin") == "capacitor://localhost"


def test_profile_with_setup_preferences(client):
    h = register(client, "setup@example.com")
    prof = {**PROFILE, "goal": "strength", "location": "gym", "days_per_week": 5, "session_minutes": 45,
            "experience": "intermediate", "equipment": ["dumbbells", "barbell", "machines"]}
    r = client.put("/api/profile", json=prof, headers=h)
    assert r.status_code == 200 and r.json()["profile"]["equipment"] == ["dumbbells", "barbell", "machines"]
    m = client.post("/api/metrics", json=prof).json()
    assert m["target_calories"] > m["tdee"]  # strength goal = small surplus
    assert client.put("/api/profile", json={**prof, "equipment": ["laser"]}, headers=h).status_code == 422


def test_workout_logging_bests_and_streak(client):
    h = register(client, "lifter@example.com")
    w = {"title": "Push Day", "started_at": "2026-12-08T07:00:00+05:30", "duration_s": 2700, "feeling": "right",
         "exercises": [{"name": "Bench Press", "sets": [{"reps": 8, "weight_kg": 60}, {"reps": 8, "weight_kg": 62.5}, {"reps": 6, "weight_kg": 62.5, "done": False}]}]}
    r = client.post("/api/workouts", json=w, headers=h)
    assert r.status_code == 201, r.text
    body = r.json()
    assert body["workout"]["sets_done"] == 2 and body["workout"]["volume_kg"] == 980.0
    assert [b["weight_kg"] for b in body["new_bests"]] == [62.5]
    again = client.post("/api/workouts", json=w, headers=h).json()
    assert again["new_bests"] == []  # same weight is not a new best
    assert len(client.get("/api/workouts", headers=h).json()) == 2
