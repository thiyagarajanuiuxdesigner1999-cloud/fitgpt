// Pure helpers for the Progress & Profile screens (50–56, 90–93). No React, easy to test.

const DAY = 86400000;
const pad = (n) => String(n).padStart(2, "0");
export const isoDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseDay = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const mondayOf = (d) => { const x = startOfDay(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };

export const kcalBurned = (w, weightKg) => Math.round(5 * (weightKg || 70) * ((w.duration_s || 0) / 3600));

export const RANGES = { week: "Week", month: "Month", quarter: "3 months" };

/** Calorie bars and totals for the Progress overview (50). */
export function overview(workouts, { range = "week", weightKg = 70, daysPerWeek = 3, now = new Date() } = {}) {
  const today = startOfDay(now);
  let buckets;
  if (range === "week") {
    const mon = mondayOf(today);
    buckets = Array.from({ length: 7 }, (_, i) => {
      const s = new Date(mon.getTime() + i * DAY);
      return { label: "MTWTFSS"[i], start: s, end: new Date(s.getTime() + DAY), current: isoDay(s) === isoDay(today) };
    });
  } else {
    const weeks = range === "month" ? 5 : 13;
    const mon = mondayOf(today);
    buckets = Array.from({ length: weeks }, (_, i) => {
      const s = new Date(mon.getTime() - (weeks - 1 - i) * 7 * DAY);
      return { label: range === "month" ? `W${i + 1}` : (i % 3 === 0 ? s.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : ""), start: s, end: new Date(s.getTime() + 7 * DAY), current: i === weeks - 1 };
    });
  }
  const from = buckets[0].start; const to = buckets[buckets.length - 1].end;
  const inRange = workouts.filter((w) => { const t = new Date(w.started_at); return t >= from && t < to; });
  const bars = buckets.map((b) => ({ ...b, kcal: inRange.filter((w) => { const t = new Date(w.started_at); return t >= b.start && t < b.end; }).reduce((s, w) => s + kcalBurned(w, weightKg), 0) }));
  const seconds = inRange.reduce((s, w) => s + (w.duration_s || 0), 0);
  // Planned sessions in the period so far (whole weeks for month/quarter, days elapsed for the week view)
  const weeksElapsed = range === "week" ? ((today.getDay() + 6) % 7 + 1) / 7 : buckets.length - 1 + ((today.getDay() + 6) % 7 + 1) / 7;
  const planned = Math.max(1, Math.round(daysPerWeek * weeksElapsed));
  const sessions = new Set(inRange.map((w) => isoDay(new Date(w.started_at)))).size;
  return { bars, workouts: inRange.length, seconds, kcal: bars.reduce((s, b) => s + b.kcal, 0), goalPct: Math.min(100, Math.round((sessions / planned) * 100)) };
}

export const duration = (s) => { const h = Math.floor(s / 3600); const m = Math.round((s % 3600) / 60); return h ? `${h}h ${pad(m)}m` : `${m}m`; };

/** Weight trend (51): weekly averages, change this month, latest entries. weights are sorted by day ascending. */
export function weightTrend(weights, now = new Date()) {
  const sorted = [...weights].sort((a, b) => (a.day < b.day ? -1 : 1));
  const latest = sorted[sorted.length - 1] || null;
  const mon = mondayOf(now);
  const weeks = Array.from({ length: 5 }, (_, i) => {
    const s = new Date(mon.getTime() - (4 - i) * 7 * DAY); const e = new Date(s.getTime() + 7 * DAY);
    const vals = sorted.filter((w) => { const d = parseDay(w.day); return d >= s && d < e; }).map((w) => w.weight_kg);
    return { label: `W${i + 1}`, avg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null, current: i === 4 };
  });
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const before = [...sorted].reverse().find((w) => parseDay(w.day) < monthStart);
  const firstThisMonth = sorted.find((w) => parseDay(w.day) >= monthStart);
  const base = before || firstThisMonth;
  const monthChange = latest && base && base !== latest ? round1(latest.weight_kg - base.weight_kg) : null;
  const weekAgo = latest ? [...sorted].reverse().find((w) => parseDay(w.day) <= new Date(parseDay(latest.day).getTime() - 6 * DAY)) : null;
  return { latest, weeks, monthChange, weekChange: latest && weekAgo ? round1(latest.weight_kg - weekAgo.weight_kg) : null, recent: [...sorted].reverse() };
}

export const round1 = (n) => Math.round(n * 10) / 10;
export const signed = (n, unit = "") => (n == null ? "–" : `${n > 0 ? "+" : n < 0 ? "−" : "±"}${Math.abs(n).toFixed(1)}${unit}`);

/** Best set per exercise (53). Heaviest weight wins; more reps breaks a tie. */
export function strengthRecords(workouts) {
  const best = new Map();
  const ordered = [...workouts].sort((a, b) => new Date(a.started_at) - new Date(b.started_at));
  for (const w of ordered) {
    for (const ex of w.exercises || []) {
      for (const s of ex.sets || []) {
        if (!s.done || !(s.weight_kg > 0)) continue;
        const cur = best.get(ex.name);
        if (!cur || s.weight_kg > cur.weight_kg || (s.weight_kg === cur.weight_kg && s.reps > cur.reps)) {
          best.set(ex.name, { exercise: ex.name, weight_kg: s.weight_kg, reps: s.reps, at: w.started_at });
        }
      }
    }
  }
  return [...best.values()].sort((a, b) => b.weight_kg - a.weight_kg);
}

/** How many times a new best was set (a lift beating every earlier set of that exercise). */
export function countBests(workouts) {
  const best = new Map(); let n = 0;
  for (const w of [...workouts].sort((a, b) => new Date(a.started_at) - new Date(b.started_at))) {
    for (const ex of w.exercises || []) {
      const top = Math.max(0, ...(ex.sets || []).filter((s) => s.done).map((s) => s.weight_kg || 0));
      if (top > 0 && top > (best.get(ex.name) || 0)) { if (best.has(ex.name)) n += 1; best.set(ex.name, top); }
    }
  }
  return n + best.size; // the first logged weight counts as a first best
}

/** Heaviest set per month for one exercise, last 5 months (chart on 53). */
export function monthlyBest(workouts, exercise, now = new Date()) {
  return Array.from({ length: 5 }, (_, i) => {
    const m = new Date(now.getFullYear(), now.getMonth() - (4 - i), 1); const e = new Date(m.getFullYear(), m.getMonth() + 1, 1);
    let top = 0;
    for (const w of workouts) {
      const t = new Date(w.started_at); if (t < m || t >= e) continue;
      for (const ex of w.exercises || []) if (ex.name === exercise) for (const s of ex.sets || []) if (s.done) top = Math.max(top, s.weight_kg || 0);
    }
    return { label: m.toLocaleDateString("en-GB", { month: "short" }), value: top || null, current: i === 4 };
  });
}

/** Consecutive training days ending today or yesterday. */
export function workoutStreak(workouts, now = new Date()) {
  const days = new Set(workouts.map((w) => isoDay(new Date(w.started_at))));
  const d = startOfDay(now); let n = 0;
  if (!days.has(isoDay(d))) d.setDate(d.getDate() - 1);
  while (days.has(isoDay(d))) { n += 1; d.setDate(d.getDate() - 1); }
  return n;
}

/** Longest run of consecutive training days, with the date it was reached. */
function bestStreak(workouts) {
  const days = [...new Set(workouts.map((w) => isoDay(new Date(w.started_at))))].sort();
  let best = 0; let run = 0; let prev = null; let at = null;
  for (const s of days) {
    const d = parseDay(s);
    run = prev && d - prev === DAY ? run + 1 : 1; prev = d;
    if (run > best) { best = run; at = s; }
  }
  return { best, at };
}

/** FitGPT score (0–100) over the last 7 days: workouts vs plan, days with meals logged, weigh-ins. */
export function fitScore({ workouts = [], weights = [], mealDays = [], daysPerWeek = 3, now = new Date() }) {
  const since = new Date(startOfDay(now).getTime() - 6 * DAY);
  const sessions = new Set(workouts.filter((w) => new Date(w.started_at) >= since).map((w) => isoDay(new Date(w.started_at)))).size;
  const train = Math.min(1, sessions / Math.max(1, daysPerWeek));
  const meals = Math.min(1, mealDays.filter((d) => d.meals > 0 && parseDay(String(d.day)) >= since).length / 7);
  const weighIns = Math.min(1, weights.filter((w) => parseDay(w.day) >= since).length / 3);
  return Math.round(train * 50 + meals * 30 + weighIns * 20);
}

/** Achievements (93). Each has progress toward a target; earned when progress reaches it. */
export function achievements({ workouts = [], weights = [], mealDays = [], proteinTarget = 0, profile = {}, photos = 0 }) {
  const count = workouts.length;
  const sortedW = [...workouts].sort((a, b) => new Date(a.started_at) - new Date(b.started_at));
  const nth = (n) => (sortedW[n - 1] ? sortedW[n - 1].started_at.slice(0, 10) : null);
  const bests = countBests(workouts);
  const streak = bestStreak(workouts);
  const proteinDays = proteinTarget ? mealDays.slice(-7).filter((d) => d.protein_g >= proteinTarget * 0.9).length : 0;
  const sortedWt = [...weights].sort((a, b) => (a.day < b.day ? -1 : 1));
  const start = sortedWt[0]?.weight_kg; const last = sortedWt[sortedWt.length - 1]?.weight_kg;
  const lost = start && last ? round1(Math.max(0, start - last)) : 0;
  const mealDaysCount = mealDays.filter((d) => d.meals > 0).length;
  const list = [
    { id: "w1", icon: "🏁", title: "First workout", target: 1, have: count, at: nth(1), unit: "workout" },
    { id: "w10", icon: "💪", title: "10 workouts", target: 10, have: count, at: nth(10), unit: "workouts" },
    { id: "w25", icon: "🏋️", title: "25 workouts", target: 25, have: count, at: nth(25), unit: "workouts" },
    { id: "w50", icon: "🏆", title: "50 workouts", target: 50, have: count, at: nth(50), unit: "workouts" },
    { id: "s3", icon: "🔥", title: "3-day streak", target: 3, have: streak.best, at: streak.best >= 3 ? streak.at : null, unit: "days" },
    { id: "s7", icon: "🔥", title: "7-day streak", target: 7, have: streak.best, at: streak.best >= 7 ? streak.at : null, unit: "days" },
    { id: "pb1", icon: "⭐", title: "First PB", target: 1, have: bests, unit: "PB" },
    { id: "pb10", icon: "💥", title: "10 PBs", target: 10, have: bests, unit: "PBs" },
    { id: "meal7", icon: "🥗", title: "7 days of meals", target: 7, have: mealDaysCount, unit: "days" },
    { id: "protein", icon: "🥩", title: "Protein week", target: 5, have: proteinDays, unit: "days" },
    { id: "weigh", icon: "⚖️", title: "5 weigh-ins", target: 5, have: weights.length, unit: "weigh-ins" },
    { id: "photo", icon: "📸", title: "First progress photo", target: 1, have: photos, unit: "photo" },
  ];
  if (profile.goal === "lose") {
    const goal = profile.target_weight_kg && start ? round1(Math.max(1, Math.min(5, start - profile.target_weight_kg))) : 5;
    list.push({ id: "lose", icon: "📉", title: `−${goal} kg`, target: goal, have: lost, unit: "kg" });
  }
  return list.map((a) => ({ ...a, done: a.have >= a.target, have: Math.min(a.have, a.target) }));
}

/** Body measurements (52/91). Each field shows its most recent value (entries can be partial)
 * and the change vs that field's value at least 2 weeks earlier (else the entry before). */
export const MEASURE_KEYS = ["waist_cm", "chest_cm", "hips_cm", "neck_cm", "arm_cm", "thigh_cm", "body_fat_pct"];
export function measurementDeltas(rows) {
  const history = [...rows].sort((a, b) => (a.day < b.day ? 1 : -1));
  const latest = history[0] || null;
  const current = {}; const delta = {}; const since = {};
  for (const k of MEASURE_KEYS) {
    const withK = history.filter((r) => r[k] != null);
    if (!withK.length) continue;
    const top = withK[0]; current[k] = top[k];
    const prev = withK.slice(1).find((r) => parseDay(String(top.day)) - parseDay(String(r.day)) >= 13 * DAY) || withK[1];
    if (prev) { delta[k] = round1(top[k] - prev[k]); since[k] = prev.day; }
  }
  const previous = latest && since.body_fat_pct ? history.find((r) => r.day === since.body_fat_pct) : latest && since.waist_cm ? history.find((r) => r.day === since.waist_cm) : null;
  return { latest, current, previous, delta, history };
}
