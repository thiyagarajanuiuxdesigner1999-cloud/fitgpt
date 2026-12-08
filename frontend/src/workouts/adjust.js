// 41 Pain report + 42 Plan change: which exercises load a sore area, safer swaps, and a light session.
import { LIBRARY, defaultsFor } from "./library.js";

export const AREAS = ["Neck", "Shoulder", "Elbow", "Wrist", "Chest", "Upper back", "Lower back", "Hip", "Knee", "Ankle"];

// Keywords (matched against the lower-cased exercise name) for exercises that load each area.
const LOADS = {
  Neck: ["shrug", "overhead press", "military", "deadlift", "upright row", "crunch"],
  Shoulder: ["bench", "press", "push-up", "pushup", "dip", "fly", "pec deck", "raise", "pull-up", "pullup", "chin", "pulldown", "face pull", "arnold", "pike", "skull", "overhead", "upright", "swing", "burpee"],
  Elbow: ["curl", "pushdown", "extension", "skull", "dip", "push-up", "pushup", "bench", "press", "pull-up", "pullup", "chin", "pulldown", "row"],
  Wrist: ["push-up", "pushup", "bench", "press", "curl", "plank", "burpee", "mountain climber", "dip", "skull"],
  Chest: ["bench", "chest", "push-up", "pushup", "fly", "pec deck", "dip"],
  "Upper back": ["row", "pull-up", "pullup", "chin", "pulldown", "deadlift", "face pull", "shrug"],
  "Lower back": ["deadlift", "row", "squat", "good morning", "back extension", "swing", "superman", "romanian", "rdl", "clean", "overhead press"],
  Hip: ["squat", "lunge", "deadlift", "romanian", "bridge", "hip thrust", "leg press", "split", "step-up", "swing", "leg raise", "knee raise"],
  Knee: ["squat", "lunge", "leg press", "leg extension", "split", "step-up", "jump", "burpee", "wall sit", "mountain climber"],
  Ankle: ["jump", "skipping", "rope", "lunge", "calf", "run", "squat", "burpee", "step-up", "mountain climber"],
};

export const loadsArea = (name, area) => {
  const n = ` ${String(name).toLowerCase()} `;
  return (LOADS[area] || []).some((k) => n.includes(k));
};

const groupOf = (name) => LIBRARY.find((e) => e.name.toLowerCase() === String(name).toLowerCase())?.group;

/** A swap for one exercise: same muscle group, doesn't load the sore area, not already in the session. */
export function swapFor(name, area, taken = []) {
  const group = groupOf(name);
  const used = new Set(taken.map((t) => t.toLowerCase()));
  const pool = LIBRARY.filter((e) => e.group !== "Cardio" && !loadsArea(e.name, area) && !used.has(e.name.toLowerCase()));
  // Same muscle group first; otherwise keep the session's volume with a safe beginner move elsewhere
  return pool.find((e) => e.group === group && e.level === "Beginner") || pool.find((e) => e.group === group)
    || pool.find((e) => e.level === "Beginner") || pool[0] || null;
}

/** The same session with exercises that load `area` swapped (or dropped when there is no safe swap). */
export function adjustForPain(day, area) {
  const names = day.exercises.map((e) => e.name);
  const changes = [];
  const exercises = [];
  for (const ex of day.exercises) {
    if (!loadsArea(ex.name, area)) { exercises.push(ex); continue; }
    const swap = swapFor(ex.name, area, [...names, ...exercises.map((e) => e.name)]);
    if (swap) { const d = defaultsFor(swap); exercises.push({ name: swap.name, sets: Math.min(ex.sets, d.sets), reps: d.reps, rest_seconds: d.rest_seconds }); changes.push({ from: ex.name, to: swap.name }); }
    else changes.push({ from: ex.name, to: null });
  }
  return { day: { ...day, focus: `${day.focus || day.day} (adjusted)`, exercises }, changes };
}

/** 20-minute light mobility session for tired days or when pain is severe. */
export const MOBILITY = {
  day: "Recovery", focus: "Light mobility",
  exercises: [
    { name: "Cat-Cow", sets: 2, reps: "10", rest_seconds: 20 },
    { name: "World's Greatest Stretch", sets: 2, reps: "5 each side", rest_seconds: 20 },
    { name: "Glute Bridge", sets: 2, reps: "12", rest_seconds: 30 },
    { name: "Dead Bug", sets: 2, reps: "8 each side", rest_seconds: 30 },
    { name: "Band Pull-Apart", sets: 2, reps: "15", rest_seconds: 30 },
    { name: "Easy Walk", sets: 1, reps: "8 min", rest_seconds: 0 },
  ],
};

/** Mobility without moves that load the sore area. */
export const mobilityFor = (area) => ({ ...MOBILITY, exercises: MOBILITY.exercises.filter((e) => !area || !loadsArea(e.name, area)) });

// Reported pain is kept on the device for 7 days so the plan keeps flagging affected exercises.
const KEY = "fitgpt-pain";
const WEEK = 7 * 86400000;
export function readPain(now = Date.now()) {
  try { const p = JSON.parse(localStorage.getItem(KEY)); return p && now - p.at < WEEK ? p : null; } catch { return null; }
}
export const savePain = (area, severity, now = Date.now()) => { try { localStorage.setItem(KEY, JSON.stringify({ area, severity, at: now })); } catch { /* optional */ } };
export const clearPain = () => { try { localStorage.removeItem(KEY); } catch { /* optional */ } };
