import assert from "node:assert/strict";
import { assess, bmi, fitnessScore, navyBodyFat, scoreLabel } from "./score.js";

// Navy formula: 178 cm man, waist 85, neck 38 → about 17–18 %
const m = navyBodyFat({ sex: "male", heightCm: 178, waist: 85, neck: 38 });
assert.ok(m > 15 && m < 20, `male ${m}`);
const f = navyBodyFat({ sex: "female", heightCm: 165, waist: 75, neck: 33, hips: 100 });
assert.ok(f > 25 && f < 35, `female ${f}`);
assert.equal(navyBodyFat({ sex: "female", heightCm: 165, waist: 75, neck: 33 }), null); // hips missing
assert.equal(navyBodyFat({ sex: "male", heightCm: 178, waist: 30, neck: 38 }), null); // waist < neck
assert.equal(navyBodyFat({ heightCm: 178 }), null);

assert.equal(bmi(70, 175), 22.9);
assert.equal(bmi(0, 175), null);

// Perfect answers + healthy body = 100; nothing answered still floors at 10
assert.equal(fitnessScore({ bodyFat: 15, bmi: 22, answers: { pushups: 3, plank: 3, cardio: 3, mobility: 3 } }), 100);
assert.equal(fitnessScore({ bodyFat: 15, bmi: 22, answers: {} }), 50);
assert.ok(fitnessScore({ bodyFat: 60, bmi: 45, answers: {} }) >= 10);
assert.equal(scoreLabel(82).tag, "GOOD");
assert.equal(scoreLabel(90).tag, "GREAT");

// Override beats the tape estimate; muscle mass follows body fat
const a = assess({ sex: "male", height_cm: 178, weight_kg: 80, goal: "gain" }, { measure: { waist: 85, neck: 38 }, bodyFatOverride: "20", answers: { pushups: 2, plank: 2, cardio: 1, mobility: 1 } });
assert.equal(a.bodyFat, 20);
assert.equal(a.muscle, 35.2);
assert.equal(a.bmi, 25.2);
assert.match(a.insight.text, /muscle/);
const b = assess({ sex: "male", height_cm: 178, weight_kg: 80 }, { measure: {} });
assert.equal(b.bodyFat, null);
assert.equal(b.muscle, null);
console.log("score tests passed");
