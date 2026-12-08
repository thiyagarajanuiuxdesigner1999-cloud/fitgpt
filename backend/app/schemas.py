from datetime import date, datetime
from typing import List, Literal, Optional

from pydantic import model_validator, BaseModel, Field

Sex = Literal["male", "female"]
Activity = Literal["sedentary", "light", "moderate", "active", "very_active"]
Goal = Literal["lose", "maintain", "gain", "fitness", "strength", "health"]
# 11 Fitness goal screen: lose = Lose Fat, gain = Build Muscle, fitness = Improve Fitness,
# strength = Gain Strength, health = General Health ("maintain" kept for older clients)


class Profile(BaseModel):
    age: int = Field(ge=16, le=100)
    sex: Sex
    height_cm: float = Field(ge=100, le=250)
    weight_kg: float = Field(ge=30, le=300)
    activity: Activity = "moderate"
    goal: Goal = "maintain"
    # 13 Workout preferences (optional so older profiles stay valid)
    location: Optional[Literal["gym", "home", "both"]] = None
    days_per_week: Optional[int] = Field(default=None, ge=1, le=7)
    session_minutes: Optional[int] = Field(default=None, ge=10, le=180)
    experience: Optional[Literal["beginner", "intermediate", "advanced"]] = None
    equipment: List[Literal["dumbbells", "barbell", "machines", "bands", "bodyweight", "kettlebell"]] = Field(default_factory=list, max_length=6)
    target_weight_kg: Optional[float] = Field(default=None, ge=30, le=300)
    # 87 Nutrition targets (optional; automatic from the profile unless custom)
    diet: Optional[Literal["veg", "egg", "nonveg"]] = None
    targets_mode: Optional[Literal["auto", "custom"]] = None
    kcal_target: Optional[int] = Field(default=None, ge=1000, le=6000)
    protein_target: Optional[int] = Field(default=None, ge=20, le=400)
    carbs_target: Optional[int] = Field(default=None, ge=0, le=900)
    fat_target: Optional[int] = Field(default=None, ge=15, le=300)
    water_target_ml: Optional[int] = Field(default=None, ge=1000, le=8000)


class Metrics(BaseModel):
    bmi: float
    bmi_category: str
    bmr: int
    tdee: int
    target_calories: int
    protein_g: int
    water_l: float


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)


Language = Literal["English", "Hindi", "Tamil", "Telugu", "Kannada", "Malayalam", "Spanish"]


class ChatRequest(BaseModel):
    messages: List[ChatMessage] = Field(min_length=1, max_length=30)
    profile: Optional[Profile] = None
    language: Language = "English"


class PlanRequest(BaseModel):
    profile: Profile
    days_per_week: int = Field(default=3, ge=1, le=7)
    minutes_per_session: int = Field(default=45, ge=15, le=120)
    equipment: Literal["none", "dumbbells", "full_gym"] = "none"
    experience: Literal["beginner", "intermediate", "advanced"] = "beginner"


class RegisterRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: str = Field(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$", max_length=255)
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: str = Field(max_length=255)
    password: str = Field(max_length=128)


class UpdateMeRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


class FeedbackIn(BaseModel):
    kind: Literal["support", "problem"] = "support"
    message: str = Field(min_length=5, max_length=4000)
    page: Optional[str] = Field(default=None, max_length=200)


class DeleteAccountRequest(BaseModel):
    password: str = Field(max_length=128)


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    profile: Optional[Profile] = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class MessageOut(BaseModel):
    id: int
    role: str
    content: str
    created_at: datetime


class Exercise(BaseModel):
    name: str
    sets: int
    reps: str
    rest_seconds: int


class WorkoutDay(BaseModel):
    day: str
    focus: str
    exercises: List[Exercise]


class WorkoutPlan(BaseModel):
    title: str
    days: List[WorkoutDay]
    tips: List[str] = []
    schedule: List[int] = []  # weekday per training day, Monday = 0
    minutes: Optional[int] = None


class ExerciseEdit(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    sets: int = Field(ge=1, le=10)
    reps: str = Field(min_length=1, max_length=20)
    rest_seconds: int = Field(ge=0, le=600)


class DayEdit(BaseModel):
    day: str = Field(min_length=1, max_length=40)
    focus: str = Field(max_length=120)
    exercises: List[ExerciseEdit] = Field(min_length=1, max_length=15)


class PlanUpdate(BaseModel):
    """A user's edits to their plan: exercises, training days and session length."""
    title: str = Field(min_length=1, max_length=200)
    days: List[DayEdit] = Field(min_length=1, max_length=7)
    tips: List[str] = Field(default=[], max_length=10)
    schedule: List[int] = Field(default=[], max_length=7)
    minutes: Optional[int] = Field(default=None, ge=15, le=120)

    @model_validator(mode="after")
    def _schedule_matches_days(self):
        if self.schedule:
            if len(self.schedule) != len(self.days):
                raise ValueError("Pick one training day for each workout day")
            if len(set(self.schedule)) != len(self.schedule) or not all(0 <= d <= 6 for d in self.schedule):
                raise ValueError("Training days must be different weekdays")
        return self


class SavedPlan(BaseModel):
    id: int
    created_at: datetime
    plan: WorkoutPlan


class WeightIn(BaseModel):
    day: date
    weight_kg: float = Field(ge=30, le=300)


class WeightOut(WeightIn):
    id: int


class SetLog(BaseModel):
    reps: int = Field(ge=0, le=200)
    weight_kg: float = Field(default=0, ge=0, le=1000)
    done: bool = True


class ExerciseLog(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    sets: List[SetLog] = Field(max_length=20)


class WorkoutIn(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    started_at: datetime
    duration_s: int = Field(ge=0, le=6 * 3600)
    feeling: Optional[Literal["easy", "right", "hard"]] = None
    exercises: List[ExerciseLog] = Field(max_length=30)


class WorkoutOut(WorkoutIn):
    id: int
    volume_kg: float
    sets_done: int


class PersonalBest(BaseModel):
    exercise: str
    weight_kg: float
    reps: int


class WorkoutSaved(BaseModel):
    workout: WorkoutOut
    new_bests: List[PersonalBest]
    streak_days: int


# ---------- Nutrition ----------

MealType = Literal["breakfast", "lunch", "snack", "dinner"]


class FoodItem(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    portion: str = Field(min_length=1, max_length=40)
    qty: float = Field(default=1, gt=0, le=20)
    kcal: float = Field(ge=0, le=3000)
    protein_g: float = Field(default=0, ge=0, le=300)
    carbs_g: float = Field(default=0, ge=0, le=500)
    fat_g: float = Field(default=0, ge=0, le=300)


class Totals(BaseModel):
    kcal: float
    protein_g: float
    carbs_g: float
    fat_g: float


class MealIn(BaseModel):
    day: date
    meal: MealType
    source: Literal["photo", "search", "manual", "plan"] = "search"
    items: List[FoodItem] = Field(min_length=1, max_length=30)


class MealOut(MealIn):
    id: int
    created_at: datetime
    totals: Totals


class WaterIn(BaseModel):
    day: date
    ml: int = Field(ge=50, le=2000)


class WaterOut(WaterIn):
    id: int
    created_at: datetime


class NutritionTargets(BaseModel):
    mode: Literal["auto", "custom"]
    kcal: int
    protein_g: int
    carbs_g: int
    fat_g: int
    water_ml: int


class DaySummary(BaseModel):
    day: date
    targets: NutritionTargets
    totals: Totals
    water_ml: int
    meals: List[MealOut]
    water: List[WaterOut]


class DayTotal(Totals):
    day: date
    water_ml: int
    meals: int


class CustomFoodIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    portion: str = Field(min_length=1, max_length=40)
    kcal: float = Field(ge=0, le=3000)
    protein_g: float = Field(default=0, ge=0, le=300)
    carbs_g: float = Field(default=0, ge=0, le=500)
    fat_g: float = Field(default=0, ge=0, le=300)


class FoodOut(CustomFoodIn):
    custom_id: Optional[int] = None


class AnalyzeRequest(BaseModel):
    image: str = Field(min_length=32, max_length=8_000_000, pattern=r"^data:image/(jpeg|png|webp);base64,")


class AnalyzeResult(BaseModel):
    items: List[FoodItem]
    demo: bool = False


# ---------- Body measurements ----------

class MeasurementIn(BaseModel):
    day: date
    waist_cm: Optional[float] = Field(default=None, ge=40, le=200)
    chest_cm: Optional[float] = Field(default=None, ge=50, le=200)
    hips_cm: Optional[float] = Field(default=None, ge=50, le=200)
    neck_cm: Optional[float] = Field(default=None, ge=20, le=70)
    arm_cm: Optional[float] = Field(default=None, ge=15, le=70)
    thigh_cm: Optional[float] = Field(default=None, ge=30, le=110)

    @model_validator(mode="after")
    def _something(self):
        if all(getattr(self, k) is None for k in ("waist_cm", "chest_cm", "hips_cm", "neck_cm", "arm_cm", "thigh_cm")):
            raise ValueError("Enter at least one measurement")
        return self


class MeasurementOut(MeasurementIn):
    id: int
    body_fat_pct: Optional[float] = None
