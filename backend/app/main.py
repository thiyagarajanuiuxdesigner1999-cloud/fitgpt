import json
import hmac
import logging
from datetime import date, datetime, timedelta, timezone
import os
import pathlib
from contextlib import asynccontextmanager
from typing import List

from dotenv import load_dotenv

load_dotenv()

from fastapi import Depends, FastAPI, HTTPException, Request, Response, status  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402
from fastapi.responses import StreamingResponse  # noqa: E402
from fastapi.staticfiles import StaticFiles  # noqa: E402
from sqlalchemy import delete, select  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402

from . import entitlements, foods, llm, nutrition, workouts  # noqa: E402
from .auth import create_access_token, current_user  # noqa: E402
from .database import Base, SessionLocal, engine, get_db  # noqa: E402
from .fitness import compute_metrics, navy_body_fat  # noqa: E402
from .models import CustomFood, Feedback, MealLog, Measurement, Message, Plan, User, WaterLog, WeightEntry, WorkoutLog  # noqa: E402
from .passwords import hash_password, verify_password  # noqa: E402
from .ratelimit import RateLimiter, client_ip  # noqa: E402
from .schemas import (  # noqa: E402
    PlanUpdate, ChangePasswordRequest, MeasurementIn, MeasurementOut, UpdateMeRequest, AnalyzeRequest, AnalyzeResult, CustomFoodIn, DaySummary, DayTotal, FoodItem, FoodOut, MealIn, MealOut, NutritionTargets, Totals, WaterIn, WaterOut,
    ChatRequest, LoginRequest, MessageOut, Metrics, PlanRequest, Profile,
    DeleteAccountRequest, FeedbackIn, RegisterRequest, SavedPlan, TokenResponse, UserOut, WeightIn, WeightOut, WorkoutIn, WorkoutOut, WorkoutPlan, WorkoutSaved,
)

logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"), format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("fitgpt")

auth_limiter = RateLimiter(limit=int(os.getenv("AUTH_RATE_PER_MIN", "10")), window_seconds=60)
ai_limiter = RateLimiter(limit=int(os.getenv("AI_RATE_PER_MIN", "20")), window_seconds=60)


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(engine)  # use Alembic migrations once the schema starts changing
    log.info("FitGPT started (mode=%s)", "openai" if llm.is_live() else "demo")
    yield


app = FastAPI(title="FitGPT API", version="3.0.0", lifespan=lifespan)

# Web dev server plus the origins the Capacitor apps use (Android: https://localhost, iOS: capacitor://localhost)
MOBILE_ORIGINS = ["capacitor://localhost", "https://localhost", "http://localhost"]
ALLOWED_ORIGINS = [o.strip() for o in os.getenv("FRONTEND_ORIGIN", "http://localhost:5173").split(",") if o.strip()] + MOBILE_ORIGINS

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    return response


def user_out(user: User) -> UserOut:
    profile = Profile.model_validate_json(user.profile_json) if user.profile_json else None
    return UserOut(id=user.id, name=user.name, email=user.email, profile=profile)


def saved_plan(plan: Plan) -> SavedPlan:
    return SavedPlan(id=plan.id, created_at=plan.created_at, plan=WorkoutPlan.model_validate_json(plan.data_json))


# ---------- Public ----------

@app.get("/api/health")
def health():
    return {"status": "ok", "mode": "openai" if llm.is_live() else "demo", "model": llm.MODEL}


@app.post("/api/metrics", response_model=Metrics)
def metrics(profile: Profile):
    return compute_metrics(profile.model_dump())


# ---------- Auth ----------

@app.post("/api/auth/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(req: RegisterRequest, request: Request, db: Session = Depends(get_db)):
    auth_limiter.check("auth:" + client_ip(request))
    email = req.email.strip().lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(status_code=409, detail="An account with this email already exists")
    user = User(email=email, name=req.name.strip(), password_hash=hash_password(req.password))
    db.add(user)
    db.commit()
    return TokenResponse(access_token=create_access_token(user.id), user=user_out(user))


@app.post("/api/auth/login", response_model=TokenResponse)
def login(req: LoginRequest, request: Request, db: Session = Depends(get_db)):
    auth_limiter.check("auth:" + client_ip(request))
    user = db.scalar(select(User).where(User.email == req.email.strip().lower()))
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Wrong email or password")
    return TokenResponse(access_token=create_access_token(user.id), user=user_out(user))


@app.get("/api/auth/me", response_model=UserOut)
def me(user: User = Depends(current_user)):
    return user_out(user)


@app.put("/api/auth/me", response_model=UserOut)
def update_me(req: UpdateMeRequest, user: User = Depends(current_user), db: Session = Depends(get_db)):
    user.name = req.name.strip()
    db.commit()
    return user_out(user)


@app.post("/api/auth/change-password", status_code=status.HTTP_204_NO_CONTENT)
def change_password(req: ChangePasswordRequest, request: Request, user: User = Depends(current_user), db: Session = Depends(get_db)):
    auth_limiter.check(f"pw:{user.id}")
    if not verify_password(req.current_password, user.password_hash):
        raise HTTPException(status_code=400, detail="Your current password is wrong")
    if req.new_password == req.current_password:
        raise HTTPException(status_code=400, detail="Choose a new password that's different from the old one")
    user.password_hash = hash_password(req.new_password)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


def _rows(db: Session, model, user_id: int) -> list:
    """Every column of a user's rows, JSON-ready (dates as ISO strings)."""
    out = []
    for row in db.scalars(select(model).where(model.user_id == user_id).order_by(model.id)):
        item = {}
        for col in model.__table__.columns:
            if col.name == "user_id":
                continue
            v = getattr(row, col.name)
            if isinstance(v, (date, datetime)):
                v = v.isoformat()
            elif isinstance(v, str) and col.name.endswith("_json") and v[:1] in "[{":
                try:
                    v = json.loads(v)
                except ValueError:
                    pass
            item[col.name] = v
        out.append(item)
    return out


@app.get("/api/auth/export")
def export_data(user: User = Depends(current_user), db: Session = Depends(get_db)):
    """Download a copy of everything stored for this account (GDPR / DPDP data access)."""
    data = {
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "account": {"id": user.id, "name": user.name, "email": user.email,
                    "created_at": user.created_at.isoformat() if getattr(user, "created_at", None) else None},
        "profile": json.loads(user.profile_json) if getattr(user, "profile_json", None) else None,
        "coach_messages": _rows(db, Message, user.id),
        "plans": _rows(db, Plan, user.id),
        "workouts": _rows(db, WorkoutLog, user.id),
        "meals": _rows(db, MealLog, user.id),
        "custom_foods": _rows(db, CustomFood, user.id),
        "water": _rows(db, WaterLog, user.id),
        "weights": _rows(db, WeightEntry, user.id),
        "measurements": _rows(db, Measurement, user.id),
        "support_messages": _rows(db, Feedback, user.id),
    }
    body = json.dumps(data, ensure_ascii=False, indent=2)
    return Response(content=body, media_type="application/json",
                    headers={"Content-Disposition": 'attachment; filename="fitgpt-data.json"'})


@app.post("/api/auth/delete-account", status_code=status.HTTP_204_NO_CONTENT)
def delete_account(req: DeleteAccountRequest, request: Request, user: User = Depends(current_user), db: Session = Depends(get_db)):
    """Permanently deletes the account and all its data (required by App Store and Google Play)."""
    auth_limiter.check("auth:" + client_ip(request))
    if not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=403, detail="Password is incorrect")
    db.delete(user)  # cascades to messages, plans and weight entries
    db.commit()
    log.info("Deleted account %s", user.id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@app.post("/api/feedback", status_code=status.HTTP_201_CREATED)
def send_feedback(req: FeedbackIn, request: Request, user: User = Depends(current_user), db: Session = Depends(get_db)):
    """72 Help and support: store the message so the team can reply by email."""
    auth_limiter.check("feedback:" + client_ip(request))
    db.add(Feedback(user_id=user.id, kind=req.kind, message=req.message.strip(), page=req.page))
    db.commit()
    log.info("Feedback (%s) from user %s", req.kind, user.id)
    return {"ok": True}


@app.put("/api/profile", response_model=UserOut)
def save_profile(profile: Profile, user: User = Depends(current_user), db: Session = Depends(get_db)):
    user.profile_json = profile.model_dump_json()
    db.commit()
    return user_out(user)


# ---------- Chat (streaming + history) ----------

@app.post("/api/chat")
async def chat(req: ChatRequest, user: User = Depends(current_user), db: Session = Depends(get_db)):
    """Streams the coach's reply token by token and saves both sides of the exchange."""
    if req.messages[-1].role != "user":
        raise HTTPException(status_code=400, detail="Last message must be from the user")
    ai_limiter.check(f"user:{user.id}")
    entitlements.consume(db, user.id, "chat")
    db.add(Message(user_id=user.id, role="user", content=req.messages[-1].content))
    db.commit()

    user_id = user.id
    profile = req.profile or (Profile.model_validate_json(user.profile_json) if user.profile_json else None)

    async def stream_and_save():
        reply: List[str] = []
        try:
            async for token in llm.stream_chat(req.messages, profile, req.language):
                reply.append(token)
                yield token
        finally:  # runs even if the user presses Stop, so partial answers are kept
            text = "".join(reply).strip()
            if text:
                with SessionLocal() as s:
                    s.add(Message(user_id=user_id, role="assistant", content=text))
                    s.commit()

    return StreamingResponse(
        stream_and_save(),
        media_type="text/plain; charset=utf-8",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@app.get("/api/history", response_model=List[MessageOut])
def history(limit: int = 50, user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.scalars(
        select(Message).where(Message.user_id == user.id).order_by(Message.id.desc()).limit(min(max(limit, 1), 500))
    ).all()
    return [MessageOut(id=m.id, role=m.role, content=m.content, created_at=m.created_at) for m in reversed(rows)]


@app.delete("/api/history", status_code=status.HTTP_204_NO_CONTENT)
def clear_history(user: User = Depends(current_user), db: Session = Depends(get_db)):
    db.execute(delete(Message).where(Message.user_id == user.id))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ---------- Workout plans ----------

@app.post("/api/plan", response_model=SavedPlan, status_code=status.HTTP_201_CREATED)
async def create_plan(req: PlanRequest, user: User = Depends(current_user), db: Session = Depends(get_db)):
    ai_limiter.check(f"user:{user.id}")
    entitlements.consume(db, user.id, "plan")
    try:
        plan = await llm.generate_plan(req)
    except Exception as exc:
        log.exception("Plan generation failed")
        raise HTTPException(status_code=502, detail=f"Could not generate plan: {type(exc).__name__}")
    row = Plan(user_id=user.id, title=plan.title[:200], data_json=plan.model_dump_json())
    db.add(row)
    db.commit()
    return saved_plan(row)


@app.get("/api/plans", response_model=List[SavedPlan])
def list_plans(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(Plan).where(Plan.user_id == user.id).order_by(Plan.id.desc())).all()
    return [saved_plan(p) for p in rows]


@app.put("/api/plans/{plan_id}", response_model=SavedPlan)
def update_plan(plan_id: int, body: PlanUpdate, user: User = Depends(current_user), db: Session = Depends(get_db)):
    row = db.get(Plan, plan_id)
    if row is None or row.user_id != user.id:
        raise HTTPException(status_code=404, detail="Plan not found")
    row.title = body.title[:200]
    row.data_json = WorkoutPlan.model_validate(body.model_dump()).model_dump_json()
    db.commit()
    return saved_plan(row)


@app.delete("/api/plans/{plan_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_plan(plan_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    row = db.get(Plan, plan_id)
    if row is None or row.user_id != user.id:
        raise HTTPException(status_code=404, detail="Plan not found")
    db.delete(row)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ---------- Weight progress ----------

def weight_out(w: WeightEntry) -> WeightOut:
    return WeightOut(id=w.id, day=w.day, weight_kg=w.weight_kg)


@app.get("/api/progress", response_model=List[WeightOut])
def list_weights(user: User = Depends(current_user), db: Session = Depends(get_db)):
    query = select(WeightEntry).where(WeightEntry.user_id == user.id)
    if not entitlements.is_pro(db, user.id):  # free plan: last 30 days of history
        query = query.where(WeightEntry.day >= date.today() - timedelta(days=entitlements.FREE_HISTORY_DAYS))
    rows = db.scalars(query.order_by(WeightEntry.day)).all()
    return [weight_out(w) for w in rows]


@app.post("/api/progress", response_model=WeightOut)
def log_weight(entry: WeightIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    """One entry per day: logging the same day again updates it."""
    row = db.scalar(select(WeightEntry).where(WeightEntry.user_id == user.id, WeightEntry.day == entry.day))
    if row:
        row.weight_kg = entry.weight_kg
    else:
        row = WeightEntry(user_id=user.id, day=entry.day, weight_kg=entry.weight_kg)
        db.add(row)
    db.commit()
    return weight_out(row)


@app.delete("/api/progress/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_weight(entry_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    row = db.get(WeightEntry, entry_id)
    if row is None or row.user_id != user.id:
        raise HTTPException(status_code=404, detail="Entry not found")
    db.delete(row)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ---------- Workout logging ----------

def _workout_in(row: WorkoutLog) -> WorkoutIn:
    return WorkoutIn(title=row.title, started_at=row.started_at, duration_s=row.duration_s, feeling=row.feeling,
                     exercises=json.loads(row.data_json))


@app.post("/api/workouts", response_model=WorkoutSaved, status_code=status.HTTP_201_CREATED)
def save_workout(w: WorkoutIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(WorkoutLog).where(WorkoutLog.user_id == user.id)).all()
    previous = [_workout_in(r) for r in rows]
    row = WorkoutLog(user_id=user.id, title=w.title, started_at=w.started_at, duration_s=w.duration_s, feeling=w.feeling,
                     data_json=json.dumps([e.model_dump() for e in w.exercises]))
    db.add(row)
    db.commit()
    days = {r.started_at.date() for r in rows} | {w.started_at.date()}
    return WorkoutSaved(workout=workouts.to_out(row.id, w), new_bests=workouts.new_bests(previous, w),
                        streak_days=workouts.streak(days, date.today()))


@app.get("/api/workouts", response_model=List[WorkoutOut])
def list_workouts(limit: int = 50, user: User = Depends(current_user), db: Session = Depends(get_db)):
    q = select(WorkoutLog).where(WorkoutLog.user_id == user.id)
    if not entitlements.is_pro(db, user.id):  # free plan: last 30 days of history
        q = q.where(WorkoutLog.started_at >= datetime.now(timezone.utc) - timedelta(days=entitlements.FREE_HISTORY_DAYS))
    rows = db.scalars(q.order_by(WorkoutLog.started_at.desc()).limit(min(max(limit, 1), 200))).all()
    return [workouts.to_out(r.id, _workout_in(r)) for r in rows]


@app.get("/api/workouts/{workout_id}", response_model=WorkoutOut)
def get_workout(workout_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    row = db.get(WorkoutLog, workout_id)
    if row is None or row.user_id != user.id:
        raise HTTPException(status_code=404, detail="Workout not found")
    return workouts.to_out(row.id, _workout_in(row))


# ---------- Body measurements ----------

def _measurement_out(m: Measurement, user: User) -> MeasurementOut:
    p = json.loads(user.profile_json) if user.profile_json else None
    bf = navy_body_fat(p["sex"], p["height_cm"], m.waist_cm, m.neck_cm, m.hips_cm) if p else None
    return MeasurementOut(id=m.id, day=m.day, waist_cm=m.waist_cm, chest_cm=m.chest_cm, hips_cm=m.hips_cm, neck_cm=m.neck_cm,
                          arm_cm=m.arm_cm, thigh_cm=m.thigh_cm, body_fat_pct=bf)


@app.get("/api/measurements", response_model=List[MeasurementOut])
def list_measurements(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(Measurement).where(Measurement.user_id == user.id).order_by(Measurement.day.desc())).all()
    return [_measurement_out(m, user) for m in rows]


@app.post("/api/measurements", response_model=MeasurementOut)
def save_measurement(body: MeasurementIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    """One entry per day: saving the same day again updates it."""
    row = db.scalar(select(Measurement).where(Measurement.user_id == user.id, Measurement.day == body.day))
    if row is None:
        row = Measurement(user_id=user.id, day=body.day)
        db.add(row)
    for k, v in body.model_dump(exclude={"day"}).items():
        setattr(row, k, v)
    db.commit()
    return _measurement_out(row, user)


@app.delete("/api/measurements/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_measurement(entry_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    db.delete(_own(db, Measurement, entry_id, user, "Entry"))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ---------- Nutrition ----------

def _profile_dict(user: User) -> dict | None:
    return json.loads(user.profile_json) if user.profile_json else None


def _meal_out(row: MealLog) -> MealOut:
    items = json.loads(row.items_json)
    return MealOut(id=row.id, day=row.day, meal=row.meal, source=row.source, items=items, created_at=row.created_at,
                   totals=Totals(**nutrition.sum_items(items)))


def _own(db: Session, model, row_id: int, user: User, what: str):
    row = db.get(model, row_id)
    if row is None or row.user_id != user.id:
        raise HTTPException(status_code=404, detail=f"{what} not found")
    return row


@app.get("/api/foods", response_model=List[FoodOut])
def search_foods(q: str = "", limit: int = 30, user: User = Depends(current_user), db: Session = Depends(get_db)):
    q = q.strip()[:60]
    mine = db.scalars(select(CustomFood).where(CustomFood.user_id == user.id).order_by(CustomFood.id.desc())).all()
    mine = [c for c in mine if q.lower() in c.name.lower()] if q else mine
    out = [FoodOut(custom_id=c.id, name=c.name, portion=c.portion, kcal=c.kcal, protein_g=c.protein_g, carbs_g=c.carbs_g, fat_g=c.fat_g) for c in mine[:10]]
    out += [FoodOut(**{k: f[k] for k in ("name", "portion", "kcal", "protein_g", "carbs_g", "fat_g")}) for f in foods.search(q, max(1, min(limit, 60)))]
    return out


@app.get("/api/foods/recent", response_model=List[FoodItem])
def recent_foods(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(MealLog).where(MealLog.user_id == user.id).order_by(MealLog.id.desc()).limit(30)).all()
    seen, out = set(), []
    for r in rows:
        for it in json.loads(r.items_json):
            key = it["name"].lower()
            if key not in seen:
                seen.add(key)
                out.append(FoodItem(**{**it, "qty": 1}))
    return out[:20]


@app.post("/api/foods/custom", response_model=FoodOut, status_code=status.HTTP_201_CREATED)
def add_custom_food(body: CustomFoodIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    if db.query(CustomFood).filter(CustomFood.user_id == user.id).count() >= 200:
        raise HTTPException(status_code=400, detail="You can save up to 200 foods")
    row = CustomFood(user_id=user.id, **body.model_dump())
    db.add(row)
    db.commit()
    return FoodOut(custom_id=row.id, **body.model_dump())


@app.delete("/api/foods/custom/{food_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_custom_food(food_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    db.delete(_own(db, CustomFood, food_id, user, "Food"))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@app.get("/api/nutrition/day", response_model=DaySummary)
def nutrition_day(day: date, user: User = Depends(current_user), db: Session = Depends(get_db)):
    meals = db.scalars(select(MealLog).where(MealLog.user_id == user.id, MealLog.day == day).order_by(MealLog.created_at)).all()
    water = db.scalars(select(WaterLog).where(WaterLog.user_id == user.id, WaterLog.day == day).order_by(WaterLog.created_at)).all()
    outs = [_meal_out(m) for m in meals]
    totals = nutrition.sum_items([it.model_dump() for m in outs for it in m.items])
    return DaySummary(day=day, targets=NutritionTargets(**nutrition.targets(_profile_dict(user))), totals=Totals(**totals),
                      water_ml=sum(w.ml for w in water), meals=outs,
                      water=[WaterOut(id=w.id, day=w.day, ml=w.ml, created_at=w.created_at) for w in water])


@app.get("/api/nutrition/days", response_model=List[DayTotal])
def nutrition_days(end: date, days: int = 14, user: User = Depends(current_user), db: Session = Depends(get_db)):
    days = max(1, min(days, 60))
    start = end - timedelta(days=days - 1)
    meals = db.scalars(select(MealLog).where(MealLog.user_id == user.id, MealLog.day >= start, MealLog.day <= end)).all()
    water = db.scalars(select(WaterLog).where(WaterLog.user_id == user.id, WaterLog.day >= start, WaterLog.day <= end)).all()
    out = []
    for i in range(days):
        d = start + timedelta(days=i)
        day_meals = [m for m in meals if m.day == d]
        t = nutrition.sum_items([it for m in day_meals for it in json.loads(m.items_json)])
        out.append(DayTotal(day=d, water_ml=sum(w.ml for w in water if w.day == d), meals=len(day_meals), **t))
    return out


@app.get("/api/nutrition/plan")
def nutrition_plan(day: date, user: User = Depends(current_user)):
    profile = _profile_dict(user)
    return nutrition.meal_plan(profile, day.toordinal(), veg=bool(profile and profile.get("diet") == "veg"))


@app.post("/api/meals", response_model=MealOut, status_code=status.HTTP_201_CREATED)
def log_meal(body: MealIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    row = MealLog(user_id=user.id, day=body.day, meal=body.meal, source=body.source,
                  items_json=json.dumps([i.model_dump() for i in body.items]))
    db.add(row)
    db.commit()
    return _meal_out(row)


@app.put("/api/meals/{meal_id}", response_model=MealOut)
def update_meal(meal_id: int, body: MealIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    row = _own(db, MealLog, meal_id, user, "Meal")
    row.day, row.meal = body.day, body.meal
    row.items_json = json.dumps([i.model_dump() for i in body.items])
    db.commit()
    return _meal_out(row)


@app.delete("/api/meals/{meal_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_meal(meal_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    db.delete(_own(db, MealLog, meal_id, user, "Meal"))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@app.post("/api/meals/analyze", response_model=AnalyzeResult)
async def analyze_meal(body: AnalyzeRequest, user: User = Depends(current_user), db: Session = Depends(get_db)):
    ai_limiter.check(f"user:{user.id}")
    entitlements.consume(db, user.id, "meal_scan")
    try:
        items, demo = await llm.analyze_meal(body.image)
    except Exception as exc:
        log.exception("Meal photo analysis failed")
        raise HTTPException(status_code=502, detail=f"Could not read the photo: {type(exc).__name__}")
    return AnalyzeResult(items=items, demo=demo)


@app.post("/api/water", response_model=WaterOut, status_code=status.HTTP_201_CREATED)
def log_water(body: WaterIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    row = WaterLog(user_id=user.id, day=body.day, ml=body.ml)
    db.add(row)
    db.commit()
    return WaterOut(id=row.id, day=row.day, ml=row.ml, created_at=row.created_at)


@app.delete("/api/water/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_water(entry_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    db.delete(_own(db, WaterLog, entry_id, user, "Entry"))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ---------- FitGPT Pro ----------

@app.get("/api/billing/status")
def billing_status(user: User = Depends(current_user), db: Session = Depends(get_db)):
    pro = entitlements.is_pro(db, user.id)
    sub = user.subscription
    return {
        "plan": "pro" if pro else "free",
        "status": sub.status if sub else "none",
        "product_id": sub.product_id if sub else None,
        "expires_at": sub.expires_at.isoformat() if sub and sub.expires_at else None,
        "usage": None if pro else entitlements.usage(db, user.id),
        "limits": {k: {"limit": v.limit, "period": v.period} for k, v in entitlements.LIMITS.items()},
    }


@app.post("/api/billing/revenuecat-webhook")
async def revenuecat_webhook(request: Request, db: Session = Depends(get_db)):
    """RevenueCat calls this after Google Play / App Store purchases, renewals and expirations."""
    secret = os.getenv("REVENUECAT_WEBHOOK_SECRET", "")
    given = request.headers.get("authorization", "")
    if not secret or not hmac.compare_digest(given, f"Bearer {secret}"):
        raise HTTPException(status_code=401, detail="Invalid webhook authorization")
    payload = await request.json()
    result = entitlements.apply_store_event(db, payload.get("event", {}))
    log.info("RevenueCat webhook: %s", result)
    return {"ok": True, "result": result}


# ---------- Frontend (production build) ----------
# In Docker the React build is copied to ./static and served by FastAPI, so one service runs the whole app.

STATIC_DIR = pathlib.Path(os.getenv("STATIC_DIR", pathlib.Path(__file__).resolve().parent.parent / "static"))
if STATIC_DIR.is_dir():
    app.mount("/", StaticFiles(directory=STATIC_DIR, html=True), name="web")
