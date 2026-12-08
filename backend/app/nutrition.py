"""Nutrition: daily targets, meal totals and a daily meal plan built from the food list."""

from .fitness import compute_metrics
from .foods import BY_NAME

MEALS = ("breakfast", "lunch", "snack", "dinner")
SPLIT = {"breakfast": 0.25, "lunch": 0.35, "snack": 0.10, "dinner": 0.30}
TIMES = {"breakfast": "08:00", "lunch": "13:00", "snack": "17:30", "dinner": "20:30"}

# Meal ideas: (food name, portions). Scaled to each meal's calorie budget.
IDEAS = {
    "breakfast": [
        [("Ragi dosa", 1), ("Boiled eggs", 1), ("Peanut chutney", 1)],
        [("Idli", 2), ("Sambar", 1), ("Coconut chutney", 1)],
        [("Oats", 1), ("Milk", 1), ("Banana", 1), ("Almonds", 1)],
        [("Paneer bhurji", 1), ("Chapati", 2)],
        [("Omelette", 1), ("Brown bread", 1), ("Apple", 1)],
    ],
    "lunch": [
        [("Rice", 1), ("Chicken curry", 1), ("Mixed vegetables", 1)],
        [("Chapati", 3), ("Dal tadka", 1), ("Palak paneer", 1), ("Curd", 1)],
        [("Brown rice", 1), ("Rajma", 1), ("Green salad", 1)],
        [("Rice", 1), ("Fish curry", 1), ("Sambar", 1)],
        [("Chicken biryani", 1), ("Curd", 1)],
    ],
    "snack": [
        [("Whey protein", 1), ("Banana", 1)],
        [("Roasted chana", 1), ("Buttermilk", 1)],
        [("Greek yogurt", 1), ("Dates", 1)],
        [("Sprouts salad", 1)],
        [("Boiled eggs", 1), ("Orange", 1)],
    ],
    "dinner": [
        [("Chapati", 2), ("Grilled chicken breast", 1), ("Mixed vegetables", 1)],
        [("Khichdi", 1), ("Curd", 1), ("Green salad", 1)],
        [("Grilled fish", 1), ("Quinoa", 1), ("Green salad", 1)],
        [("Chapati", 2), ("Paneer tikka", 1), ("Dal tadka", 1)],
        [("Brown rice", 1), ("Soya chunks curry", 1), ("Bhindi fry", 1)],
    ],
}
VEG_FREE = {"Boiled eggs", "Omelette", "Chicken curry", "Fish curry", "Chicken biryani", "Grilled chicken breast", "Grilled fish", "Whey protein"}


def protein_per_kg(goal: str) -> float:
    return 2.0 if goal in ("gain", "strength") else 1.8 if goal == "lose" else 1.6


def targets(profile: dict | None) -> dict:
    """Daily targets: automatic from the profile, or the user's custom numbers."""
    if not profile:
        return {"mode": "auto", "kcal": 2000, "protein_g": 100, "carbs_g": 250, "fat_g": 65, "water_ml": 2500}
    m = compute_metrics(profile)
    kcal = m["target_calories"]
    protein = round(profile["weight_kg"] * protein_per_kg(profile["goal"]))
    fat = round(kcal * 0.27 / 9)
    carbs = max(0, round((kcal - protein * 4 - fat * 9) / 4))
    auto = {"mode": "auto", "kcal": kcal, "protein_g": protein, "carbs_g": carbs, "fat_g": fat, "water_ml": int(m["water_l"] * 1000)}
    if profile.get("targets_mode") == "custom":
        for key, field in (("kcal", "kcal_target"), ("protein_g", "protein_target"), ("carbs_g", "carbs_target"), ("fat_g", "fat_target")):
            if profile.get(field):
                auto[key] = profile[field]
        auto["mode"] = "custom"
    if profile.get("water_target_ml"):
        auto["water_ml"] = profile["water_target_ml"]
    return auto


def item_totals(item: dict) -> dict:
    q = item.get("qty", 1) or 0
    return {k: round(item[k] * q, 1) for k in ("kcal", "protein_g", "carbs_g", "fat_g")}


def sum_items(items: list[dict]) -> dict:
    out = {"kcal": 0.0, "protein_g": 0.0, "carbs_g": 0.0, "fat_g": 0.0}
    for it in items:
        for k, v in item_totals(it).items():
            out[k] += v
    return {k: round(v, 1) for k, v in out.items()}


def _scale(idea: list[tuple[str, float]], budget: float) -> dict:
    items = [dict(BY_NAME[n.lower()], qty=q) for n, q in idea]
    base = sum_items(items)["kcal"] or 1
    factor = min(3.0, max(0.5, round(budget / base * 4) / 4))
    for it in items:
        it["qty"] = round(it["qty"] * factor * 4) / 4 or 0.25
        it.pop("tags", None)
    return {"items": items, "totals": sum_items(items)}


def meal_plan(profile: dict | None, day_index: int, veg: bool = False) -> dict:
    """One day of meals; each meal offers a few options, rotating by day."""
    t = targets(profile)
    meals = []
    for meal in MEALS:
        ideas = [i for i in IDEAS[meal] if not (veg and any(n in VEG_FREE for n, _ in i))] or IDEAS[meal]
        start = day_index % len(ideas)
        ordered = ideas[start:] + ideas[:start]
        budget = t["kcal"] * SPLIT[meal]
        meals.append({"meal": meal, "time": TIMES[meal], "kcal_budget": round(budget), "options": [_scale(i, budget) for i in ordered[:3]]})
    return {"targets": t, "meals": meals}


def demo_estimate() -> list[dict]:
    """Used for meal photos when no OpenAI key is set, so the flow can be tried end to end."""
    return [dict(BY_NAME[n.lower()], qty=q) for n, q in (("Rice", 1), ("Chicken curry", 1), ("Mixed vegetables", 1))]
