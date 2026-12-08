"""Pure fitness calculations (no external dependencies, easy to unit test)."""

ACTIVITY_FACTORS = {
    "sedentary": 1.2,
    "light": 1.375,
    "moderate": 1.55,
    "active": 1.725,
    "very_active": 1.9,
}

GOAL_ADJUSTMENT = {"lose": -500, "maintain": 0, "gain": 300, "fitness": 0, "strength": 200, "health": 0}
MIN_CALORIES = {"male": 1500, "female": 1200}


def bmi(weight_kg: float, height_cm: float) -> float:
    height_m = height_cm / 100
    return round(weight_kg / (height_m ** 2), 1)


def bmi_category(value: float) -> str:
    if value < 18.5:
        return "Underweight"
    if value < 25:
        return "Normal"
    if value < 30:
        return "Overweight"
    return "Obese"


def bmr(weight_kg: float, height_cm: float, age: int, sex: str) -> int:
    """Mifflin-St Jeor equation."""
    base = 10 * weight_kg + 6.25 * height_cm - 5 * age
    return round(base + (5 if sex == "male" else -161))


def tdee(bmr_value: float, activity: str) -> int:
    return round(bmr_value * ACTIVITY_FACTORS[activity])


def target_calories(tdee_value: int, goal: str, sex: str) -> int:
    target = tdee_value + GOAL_ADJUSTMENT[goal]
    return max(target, MIN_CALORIES[sex])


def protein_grams(weight_kg: float) -> int:
    return round(weight_kg * 1.6)


def compute_metrics(profile: dict) -> dict:
    b = bmi(profile["weight_kg"], profile["height_cm"])
    base = bmr(profile["weight_kg"], profile["height_cm"], profile["age"], profile["sex"])
    daily = tdee(base, profile["activity"])
    return {
        "bmi": b,
        "bmi_category": bmi_category(b),
        "bmr": base,
        "tdee": daily,
        "target_calories": target_calories(daily, profile["goal"], profile["sex"]),
        "protein_g": protein_grams(profile["weight_kg"]),
        "water_l": round(profile["weight_kg"] * 0.035, 1),
    }
