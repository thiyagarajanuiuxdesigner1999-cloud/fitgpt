from app import nutrition
from tests.test_api import PROFILE, register

PNG = "data:image/png;base64," + "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="


def test_targets_auto_and_custom():
    auto = nutrition.targets(PROFILE)
    assert auto["mode"] == "auto" and auto["kcal"] > 1000
    assert abs(auto["protein_g"] * 4 + auto["carbs_g"] * 4 + auto["fat_g"] * 9 - auto["kcal"]) < 15
    custom = nutrition.targets({**PROFILE, "targets_mode": "custom", "kcal_target": 2100, "protein_target": 130})
    assert custom["mode"] == "custom" and custom["kcal"] == 2100 and custom["protein_g"] == 130


def test_meal_plan_fits_budget_and_respects_veg():
    plan = nutrition.meal_plan(PROFILE, 5, veg=True)
    assert [m["meal"] for m in plan["meals"]] == list(nutrition.MEALS)
    for m in plan["meals"]:
        top = m["options"][0]
        assert abs(top["totals"]["kcal"] - m["kcal_budget"]) / m["kcal_budget"] < 0.35
        assert not any(i["name"] in nutrition.VEG_FREE for o in m["options"] for i in o["items"])


def test_meal_logging_day_summary_and_privacy(client):
    h = register(client, "eater@example.com")
    client.put("/api/profile", json=PROFILE, headers=h)
    meal = {"day": "2026-12-08", "meal": "lunch", "items": [
        {"name": "Rice", "portion": "1 cup", "qty": 2, "kcal": 200, "protein_g": 4, "carbs_g": 44, "fat_g": 0.5},
        {"name": "Dal tadka", "portion": "1 bowl", "kcal": 180, "protein_g": 9, "carbs_g": 24, "fat_g": 5}]}
    r = client.post("/api/meals", json=meal, headers=h)
    assert r.status_code == 201, r.text
    mid = r.json()["id"]
    assert r.json()["totals"]["kcal"] == 580
    client.post("/api/water", json={"day": "2026-12-08", "ml": 500}, headers=h)
    day = client.get("/api/nutrition/day?day=2026-12-08", headers=h).json()
    assert day["totals"]["kcal"] == 580 and day["water_ml"] == 500 and len(day["meals"]) == 1 and day["targets"]["kcal"] > 0
    week = client.get("/api/nutrition/days?end=2026-12-08&days=7", headers=h).json()
    assert len(week) == 7 and week[-1]["kcal"] == 580 and week[0]["kcal"] == 0
    meal["items"] = meal["items"][:1]
    assert client.put(f"/api/meals/{mid}", json=meal, headers=h).json()["totals"]["kcal"] == 400
    other = register(client, "snoop@example.com")
    assert client.delete(f"/api/meals/{mid}", headers=other).status_code == 404
    assert client.get("/api/nutrition/day?day=2026-12-08", headers=other).json()["meals"] == []
    assert client.delete(f"/api/meals/{mid}", headers=h).status_code == 204
    assert client.post("/api/meals", json={**meal, "items": []}, headers=h).status_code == 422


def test_food_search_custom_foods_and_recent(client):
    h = register(client, "foodie@example.com")
    assert client.get("/api/foods?q=idli", headers=h).json()[0]["name"] == "Idli"
    r = client.post("/api/foods/custom", json={"name": "Paneer wrap", "portion": "1 wrap", "kcal": 430, "protein_g": 24}, headers=h)
    assert r.status_code == 201
    found = client.get("/api/foods?q=paneer", headers=h).json()
    assert found[0]["name"] == "Paneer wrap" and found[0]["custom_id"] == r.json()["custom_id"]
    client.post("/api/meals", json={"day": "2026-12-08", "meal": "snack", "items": [{"name": "Banana", "portion": "1 medium", "qty": 2, "kcal": 105}]}, headers=h)
    recent = client.get("/api/foods/recent", headers=h).json()
    assert recent[0]["name"] == "Banana" and recent[0]["qty"] == 1


def test_meal_photo_demo_and_free_limit(client):
    h = register(client, "camera@example.com")
    for _ in range(2):
        r = client.post("/api/meals/analyze", json={"image": PNG}, headers=h)
        assert r.status_code == 200 and r.json()["demo"] is True and r.json()["items"]
    r = client.post("/api/meals/analyze", json={"image": PNG}, headers=h)
    assert r.status_code == 402 and r.json()["detail"]["code"] == "limit_reached"
    assert client.post("/api/meals/analyze", json={"image": "not-an-image"}, headers=h).status_code == 422


def test_meal_plan_endpoint(client):
    h = register(client, "planner2@example.com")
    client.put("/api/profile", json={**PROFILE, "diet": "veg"}, headers=h)
    plan = client.get("/api/nutrition/plan?day=2026-12-08", headers=h).json()
    assert len(plan["meals"]) == 4 and len(plan["meals"][0]["options"]) == 3
