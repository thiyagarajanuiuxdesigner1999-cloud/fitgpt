import assert from "node:assert/strict";
import { adjustForPain, loadsArea, mobilityFor, swapFor } from "./adjust.js";
assert.ok(loadsArea("Bench Press", "Shoulder")); assert.ok(!loadsArea("Leg Curl", "Shoulder")); assert.ok(loadsArea("Back Squat", "Knee"));
const day = { day: "Day 1", focus: "Push", exercises: [
  { name: "Bench Press", sets: 4, reps: "8-12", rest_seconds: 60 }, { name: "Cable Fly", sets: 3, reps: "12", rest_seconds: 45 }, { name: "Plank", sets: 3, reps: "30 s", rest_seconds: 45 }] };
const { day: d, changes } = adjustForPain(day, "Shoulder");
assert.equal(changes.length, 2);
for (const e of d.exercises) assert.ok(!loadsArea(e.name, "Shoulder"), e.name);
assert.equal(new Set(d.exercises.map((e) => e.name)).size, d.exercises.length);
assert.ok(d.exercises.some((e) => e.name === "Plank"));
const knee = adjustForPain({ day: "L", focus: "Legs", exercises: [{ name: "Back Squat", sets: 4, reps: "6-8", rest_seconds: 120 }, { name: "Leg Curl", sets: 3, reps: "10", rest_seconds: 60 }] }, "Knee");
assert.equal(knee.changes[0].from, "Back Squat"); assert.ok(knee.changes[0].to && !loadsArea(knee.changes[0].to, "Knee"));
assert.equal(swapFor("Leg Curl", "Knee", []).group, "Legs"); // same group when one is safe
assert.ok(swapFor("Bench Press", "Shoulder", []) && !loadsArea(swapFor("Bench Press", "Shoulder", []).name, "Shoulder")); // else a safe move elsewhere
assert.ok(changes.every((c) => c.to));
assert.ok(mobilityFor("Hip").exercises.every((e) => !loadsArea(e.name, "Hip")));
console.log("adjust tests passed", JSON.stringify(changes));
