"""GPT integration. Falls back to a built-in mock coach when no API key is set,
so the app runs end to end without paying for API calls."""

import asyncio
import json
import os
from typing import AsyncIterator, List, Optional

from .fitness import compute_metrics
from .schemas import ChatMessage, FoodItem, PlanRequest, Profile, WorkoutPlan

MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

SYSTEM_PROMPT = (
    "You are FitGPT, a friendly, evidence-based fitness and nutrition coach. "
    "Give practical, concise answers in plain text (no markdown symbols like ** or #); "
    "use '- ' for bullet points where helpful. "
    "Encourage safe, sustainable habits. You are not a doctor: for injuries, pain, "
    "medical conditions, pregnancy or medications, advise seeing a qualified professional. "
    "Never recommend extreme calorie restriction, crash diets or unsafe supplements."
)

_client = None


def is_live() -> bool:
    return bool(os.getenv("OPENAI_API_KEY"))


def _get_client():
    global _client
    if _client is None:
        from openai import AsyncOpenAI  # imported lazily so mock mode needs no key

        _client = AsyncOpenAI()
    return _client


def _profile_context(profile: Optional[Profile]) -> str:
    if not profile:
        return ""
    p = profile.model_dump()
    m = compute_metrics(p)
    return (
        f"\nUser profile: {p['age']}y {p['sex']}, {p['height_cm']} cm, {p['weight_kg']} kg, "
        f"activity {p['activity']}, goal {p['goal']}. "
        + (f"Trains at {p['location']}, {p['days_per_week']} days/week, {p['session_minutes']} min, {p['experience']}, equipment: {', '.join(p['equipment']) or 'none'}. " if p.get('days_per_week') else "")
        + f"BMI {m['bmi']} ({m['bmi_category']}), maintenance ~{m['tdee']} kcal, "
        f"target ~{m['target_calories']} kcal, protein ~{m['protein_g']} g/day."
    )


async def stream_chat(messages: List[ChatMessage], profile: Optional[Profile], language: str = "English") -> AsyncIterator[str]:
    if not is_live():
        async for chunk in _mock_stream(messages[-1].content, profile):
            yield chunk
        return

    reply_in = "" if language == "English" else f"\nAlways reply in {language}, in simple everyday words. Keep exercise names in English."
    payload = [{"role": "system", "content": SYSTEM_PROMPT + _profile_context(profile) + reply_in}]
    payload += [m.model_dump() for m in messages]
    try:
        stream = await _get_client().chat.completions.create(
            model=MODEL, messages=payload, stream=True, temperature=0.6
        )
        async for event in stream:
            if event.choices and event.choices[0].delta.content:
                yield event.choices[0].delta.content
    except Exception as exc:  # surface a readable error in the chat window
        yield f"\n\n[FitGPT error: {type(exc).__name__}. Check your API key and model.]"


async def generate_plan(req: PlanRequest) -> WorkoutPlan:
    if not is_live():
        return _mock_plan(req)

    instructions = (
        "Create a weekly workout plan as JSON with this exact shape: "
        '{"title": str, "days": [{"day": str, "focus": str, "exercises": '
        '[{"name": str, "sets": int, "reps": str, "rest_seconds": int}]}], "tips": [str]}. '
        f"Exactly {req.days_per_week} training days, about {req.minutes_per_session} minutes each, "
        f"equipment: {req.equipment}, experience: {req.experience}. 4-6 exercises per day, 3 tips."
    )
    resp = await _get_client().chat.completions.create(
        model=MODEL,
        response_format={"type": "json_object"},
        temperature=0.5,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT + _profile_context(req.profile)},
            {"role": "user", "content": instructions},
        ],
    )
    return WorkoutPlan.model_validate(json.loads(resp.choices[0].message.content))


VISION_MODEL = os.getenv("OPENAI_VISION_MODEL", MODEL)


async def analyze_meal(image_data_url: str) -> tuple[list[FoodItem], bool]:
    """Estimates the foods on a plate. Returns (items, demo)."""
    if not is_live():
        from .nutrition import demo_estimate

        return [FoodItem.model_validate(i) for i in demo_estimate()], True
    instructions = (
        "Identify the foods in this meal photo and estimate each portion. Reply as JSON: "
        '{"items": [{"name": str, "portion": str, "kcal": number, "protein_g": number, "carbs_g": number, "fat_g": number}]}. '
        "Use common names (Indian dishes by their usual name), one item per dish, at most 8 items. "
        'If the photo does not show food, reply {"items": []}.'
    )
    resp = await _get_client().chat.completions.create(
        model=VISION_MODEL,
        response_format={"type": "json_object"},
        temperature=0.2,
        messages=[{"role": "user", "content": [
            {"type": "text", "text": instructions},
            {"type": "image_url", "image_url": {"url": image_data_url, "detail": "low"}},
        ]}],
    )
    raw = json.loads(resp.choices[0].message.content).get("items", [])[:8]
    items = []
    for r in raw:
        try:
            items.append(FoodItem.model_validate({**r, "qty": 1}))
        except Exception:  # skip anything the model got badly wrong
            continue
    return items, False


# ---------- Mock mode ----------

async def _mock_stream(question: str, profile: Optional[Profile]) -> AsyncIterator[str]:
    lines = [f"(Demo mode - add OPENAI_API_KEY for real GPT answers.)\n\nYou asked: \"{question}\"\n"]
    if profile:
        m = compute_metrics(profile.model_dump())
        lines.append(
            f"\nBased on your profile: BMI {m['bmi']} ({m['bmi_category']}), "
            f"about {m['target_calories']} kcal/day for your goal and ~{m['protein_g']} g protein.\n"
        )
    lines.append(
        "\nGeneral tips:\n- Train 3-4 days a week with progressive overload\n"
        "- Sleep 7-9 hours\n- Walk 7-10k steps daily\n- Keep protein in every meal\n"
    )
    for word in "".join(lines).split(" "):
        yield word + " "
        await asyncio.sleep(0.03)  # simulate token streaming


EXERCISES = {
    "none": {
        "Upper body": ["Push-ups", "Pike push-ups", "Chair dips", "Plank shoulder taps", "Superman hold"],
        "Lower body": ["Bodyweight squats", "Reverse lunges", "Glute bridges", "Wall sit", "Calf raises"],
        "Full body": ["Burpees", "Mountain climbers", "Jump squats", "Plank", "Bear crawl"],
    },
    "dumbbells": {
        "Upper body": ["Dumbbell bench press", "One-arm row", "Shoulder press", "Bicep curl", "Overhead triceps extension"],
        "Lower body": ["Goblet squat", "Romanian deadlift", "Walking lunges", "Step-ups", "Calf raises"],
        "Full body": ["Dumbbell thrusters", "Renegade rows", "Farmer's carry", "Swing", "Plank"],
    },
    "full_gym": {
        "Upper body": ["Bench press", "Lat pulldown", "Seated cable row", "Overhead press", "Triceps pushdown"],
        "Lower body": ["Back squat", "Leg press", "Romanian deadlift", "Leg curl", "Calf raise machine"],
        "Full body": ["Deadlift", "Pull-ups", "Incline dumbbell press", "Kettlebell swing", "Cable woodchop"],
    },
}


def _mock_plan(req: PlanRequest) -> WorkoutPlan:
    sets = {"beginner": 3, "intermediate": 4, "advanced": 5}[req.experience]
    reps = {"lose": "12-15", "gain": "8-12", "strength": "4-6", "fitness": "12-15"}.get(req.profile.goal, "10-12")
    focuses = ["Full body"] if req.days_per_week <= 2 else ["Upper body", "Lower body", "Full body"]
    count = max(3, min(6, req.minutes_per_session // 10))
    days = []
    for i in range(req.days_per_week):
        focus = focuses[i % len(focuses)]
        names = EXERCISES[req.equipment][focus][:count]
        days.append({
            "day": f"Day {i + 1}",
            "focus": focus,
            "exercises": [{"name": n, "sets": sets, "reps": reps, "rest_seconds": 60} for n in names],
        })
    return WorkoutPlan.model_validate({
        "title": f"{req.days_per_week}-day {req.experience} plan ({req.profile.goal} goal) - demo",
        "days": days,
        "tips": [
            "Warm up for 5-10 minutes before each session.",
            "Add a little weight or a rep each week (progressive overload).",
            "Rest at least one day between hard sessions for the same muscles.",
        ],
    })
