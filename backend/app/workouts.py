"""Workout logging: totals, personal bests and training streak."""

from datetime import date, timedelta

from .schemas import PersonalBest, WorkoutIn, WorkoutOut


def totals(w: WorkoutIn) -> tuple[float, int]:
    done = [s for e in w.exercises for s in e.sets if s.done]
    return round(sum(s.reps * s.weight_kg for s in done), 1), len(done)


def to_out(row_id: int, w: WorkoutIn) -> WorkoutOut:
    volume, sets_done = totals(w)
    return WorkoutOut(id=row_id, volume_kg=volume, sets_done=sets_done, **w.model_dump())


def bests(workouts: list[WorkoutIn]) -> dict[str, PersonalBest]:
    """Heaviest completed set per exercise (ties broken by reps)."""
    out: dict[str, PersonalBest] = {}
    for w in workouts:
        for e in w.exercises:
            key = e.name.strip().lower()
            for s in e.sets:
                if not s.done or s.weight_kg <= 0:
                    continue
                cur = out.get(key)
                if cur is None or (s.weight_kg, s.reps) > (cur.weight_kg, cur.reps):
                    out[key] = PersonalBest(exercise=e.name.strip(), weight_kg=s.weight_kg, reps=s.reps)
    return out


def new_bests(previous: list[WorkoutIn], current: WorkoutIn) -> list[PersonalBest]:
    before = bests(previous)
    now = bests([current])
    return [b for k, b in now.items() if k not in before or (b.weight_kg, b.reps) > (before[k].weight_kg, before[k].reps)]


def streak(days: set[date], today: date) -> int:
    """Consecutive days with a workout, ending today or yesterday."""
    d = today if today in days else today - timedelta(days=1)
    n = 0
    while d in days:
        n += 1
        d -= timedelta(days=1)
    return n
