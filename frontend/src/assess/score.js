// 14–15 Body assessment: pure helpers (no React), tested in score.test.mjs.

const KEY = "fitgpt-assessment";
const r1 = (n) => Math.round(n * 10) / 10;

/** US Navy body-fat estimate (%), or null when the tape numbers can't give one. */
export function navyBodyFat({ sex = "male", heightCm, waist, neck, hips }) {
  const h = Number(heightCm), w = Number(waist), n = Number(neck), hp = Number(hips);
  if (!h || !w || !n) return null;
  let bf;
  if (sex === "female") {
    if (!hp || w + hp - n <= 0) return null;
    bf = 495 / (1.29579 - 0.35004 * Math.log10(w + hp - n) + 0.221 * Math.log10(h)) - 450;
  } else {
    if (w - n <= 0) return null;
    bf = 495 / (1.0324 - 0.19077 * Math.log10(w - n) + 0.15456 * Math.log10(h)) - 450;
  }
  if (!Number.isFinite(bf)) return null;
  return r1(Math.min(60, Math.max(3, bf)));
}

export const bmi = (kg, cm) => (kg && cm ? r1(kg / (cm / 100) ** 2) : null);

/** Rough skeletal muscle mass: about 55% of lean mass. */
export const muscleMass = (kg, bodyFat) => (kg && bodyFat != null ? r1(kg * (1 - bodyFat / 100) * 0.55) : null);

// Fitness level questions; each answer scores 0–3.
export const FITNESS_QUESTIONS = [
  { id: "pushups", q: "Push-ups in one go", options: ["0–5", "6–15", "16–30", "30+"] },
  { id: "plank", q: "Plank hold", options: ["Under 30 s", "30–60 s", "1–2 min", "2 min+"] },
  { id: "cardio", q: "Jog or brisk walk without stopping", options: ["Under 5 min", "5–15 min", "15–30 min", "30 min+"] },
  { id: "mobility", q: "Touch your toes with straight legs?", options: ["Not close", "Almost", "Fingertips", "Palms flat"] },
];

const band = (v, lo, hi, soft) => (v == null ? 0.5 : v >= lo && v <= hi ? 1 : Math.max(0, 1 - Math.min(Math.abs(v - lo), Math.abs(v - hi)) / soft));

/** Fitness score out of 100: fitness answers 50, body fat 30, BMI 20. */
export function fitnessScore({ sex = "male", bodyFat, bmi: b, answers = {} }) {
  const pts = FITNESS_QUESTIONS.reduce((s, q) => s + (Number.isInteger(answers[q.id]) ? answers[q.id] : 0), 0);
  const fit = (pts / (FITNESS_QUESTIONS.length * 3)) * 50;
  const [lo, hi] = sex === "female" ? [18, 28] : [10, 20];
  const fat = band(bodyFat, lo, hi, 15) * 30;
  const mass = band(b, 18.5, 24.9, 8) * 20;
  return Math.max(10, Math.min(100, Math.round(fit + fat + mass)));
}

export function scoreLabel(score) {
  if (score >= 90) return { tag: "GREAT", title: "Excellent base!" };
  if (score >= 70) return { tag: "GOOD", title: "Strong start!" };
  if (score >= 50) return { tag: "FAIR", title: "Solid foundation" };
  return { tag: "START", title: "Your starting line" };
}

const GOAL_TIP = {
  lose: "Your plan will pair steady training with a calorie target to bring body fat down.",
  gain: "Your plan will focus on progressive strength work and enough protein to add muscle.",
  strength: "Your plan will build heavy compound lifts week by week.",
  fitness: "Your plan will mix strength and conditioning to lift your stamina.",
  health: "Your plan will build simple, regular habits you can keep.",
};

export function insight({ goal, answers = {}, bodyFat, sex = "male" }) {
  const weakest = FITNESS_QUESTIONS.reduce((w, q) => ((answers[q.id] ?? 0) < (answers[w.id] ?? 0) ? q : w), FITNESS_QUESTIONS[0]);
  const high = bodyFat != null && bodyFat > (sex === "female" ? 32 : 25);
  const title = high ? "Lowering body fat is your biggest win." : (answers[weakest.id] ?? 0) <= 1
    ? `${{ pushups: "Upper-body strength", plank: "Core strength", cardio: "Stamina", mobility: "Mobility" }[weakest.id]} is your quickest win.`
    : "Your fitness journey starts with understanding your body.";
  return { title, text: GOAL_TIP[goal] || "Use these results as your baseline for a personalised workout and nutrition plan." };
}

/** Everything the results screen shows, from the profile and the three steps. */
export function assess(profile = {}, { measure = {}, bodyFatOverride = null, answers = {} } = {}) {
  const sex = profile.sex || "male";
  const navy = navyBodyFat({ sex, heightCm: profile.height_cm, ...measure });
  const bodyFat = bodyFatOverride != null && bodyFatOverride !== "" ? r1(Number(bodyFatOverride)) : navy;
  const b = bmi(profile.weight_kg, profile.height_cm);
  const score = fitnessScore({ sex, bodyFat, bmi: b, answers });
  return { score, ...scoreLabel(score), bodyFat, navy, muscle: muscleMass(profile.weight_kg, bodyFat), bmi: b, insight: insight({ goal: profile.goal, answers, bodyFat, sex }) };
}

export function readAssessment() {
  try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch { return null; }
}
export function saveAssessment(a) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...a, at: new Date().toISOString() })); } catch { /* optional */ }
}
