import * as S from "./stats.js";
import assert from "node:assert/strict";
const now = new Date(2026, 11, 8, 12); // Tue 8 Dec 2026
const W = (d, dur, ex) => ({ started_at: new Date(2026, 11, d, 8).toISOString(), duration_s: dur, exercises: ex });
const ws = [
  W(1, 3600, [{ name: "Bench Press", sets: [{ reps: 8, weight_kg: 50, done: true }] }]),
  W(7, 2700, [{ name: "Bench Press", sets: [{ reps: 8, weight_kg: 55, done: true }, { reps: 5, weight_kg: 60, done: false }] }, { name: "Squat", sets: [{ reps: 5, weight_kg: 80, done: true }] }]),
  W(8, 1800, [{ name: "Bench Press", sets: [{ reps: 10, weight_kg: 55, done: true }] }]),
];
const o = S.overview(ws, { range: "week", weightKg: 80, daysPerWeek: 3, now });
assert.equal(o.workouts, 2); assert.equal(o.bars.length, 7); assert.equal(o.bars[0].kcal, 300); assert.equal(o.bars[1].kcal, 200); assert.ok(o.bars[1].current);
assert.equal(S.overview(ws, { range: "month", now }).bars.length, 5);
assert.equal(S.overview(ws, { range: "quarter", now }).bars.length, 13);
const r = S.strengthRecords(ws);
assert.deepEqual(r.map((x) => [x.exercise, x.weight_kg, x.reps]), [["Squat", 80, 5], ["Bench Press", 55, 10]]);
assert.equal(S.countBests(ws), 3); // bench 50 (first), bench 55, squat 80 (first)
assert.equal(S.workoutStreak(ws, now), 2);
const wt = S.weightTrend([{ id: 1, day: "2026-11-20", weight_kg: 85 }, { id: 2, day: "2026-12-01", weight_kg: 84.6 }, { id: 3, day: "2026-12-08", weight_kg: 84.2 }], now);
assert.equal(wt.latest.weight_kg, 84.2); assert.equal(wt.monthChange, -0.8); assert.equal(wt.weekChange, -0.4); assert.equal(wt.weeks.length, 5); assert.equal(wt.weeks[4].avg, 84.2);
assert.equal(S.signed(-0.8, " kg"), "−0.8 kg"); assert.equal(S.duration(4500), "1h 15m");
const m = S.measurementDeltas([{ day: "2026-11-17", waist_cm: 88, body_fat_pct: 19.7 }, { day: "2026-12-01", waist_cm: 86, body_fat_pct: 18.5 }]);
assert.equal(m.delta.waist_cm, -2); assert.equal(m.delta.body_fat_pct, -1.2);
const m2 = S.measurementDeltas([{ day: "2026-11-01", chest_cm: 102, waist_cm: 90 }, { day: "2026-11-17", chest_cm: 103, waist_cm: 88 }, { day: "2026-12-01", waist_cm: 86 }]);
assert.equal(m2.current.chest_cm, 103); assert.equal(m2.delta.chest_cm, 1); assert.equal(m2.current.waist_cm, 86); assert.equal(m2.delta.waist_cm, -2); assert.equal(m2.latest.day, "2026-12-01");
const score = S.fitScore({ workouts: ws, weights: [{ day: "2026-12-08" }], mealDays: [{ day: "2026-12-08", meals: 2 }], daysPerWeek: 3, now });
assert.equal(score, Math.round((2 / 3) * 50 + (1 / 7) * 30 + (1 / 3) * 20));
const a = S.achievements({ workouts: ws, weights: [], mealDays: [], profile: { goal: "lose" } });
assert.ok(a.find((x) => x.id === "w1").done); assert.ok(!a.find((x) => x.id === "w10").done); assert.equal(a.find((x) => x.id === "w10").have, 3);
assert.ok(a.find((x) => x.id === "pb1").done); assert.ok(a.find((x) => x.id === "lose"));
const mb = S.monthlyBest(ws, "Bench Press", now); assert.equal(mb[4].value, 60 > 55 ? 55 : 55); assert.equal(mb.length, 5);
console.log("all stats tests passed");
