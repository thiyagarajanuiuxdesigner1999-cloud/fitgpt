from datetime import date, datetime
from typing import List, Literal, Optional

from pydantic import BaseModel, Field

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


class ChatRequest(BaseModel):
    messages: List[ChatMessage] = Field(min_length=1, max_length=30)
    profile: Optional[Profile] = None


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
