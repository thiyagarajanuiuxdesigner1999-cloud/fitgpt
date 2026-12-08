import bench from "../assets/opt/w/ex-bench.webp";
import benchVideo from "../assets/opt/w/ex-bench-video.webp";
import incline from "../assets/opt/w/ex-incline.webp";
import shoulder from "../assets/opt/w/ex-shoulder.webp";
import fly from "../assets/opt/w/ex-fly.webp";
import dips from "../assets/opt/w/ex-dips.webp";
import squat from "../assets/opt/w/ex-squat.webp";
import pullup from "../assets/opt/w/ex-pullup.webp";
import back from "../assets/opt/w/ex-back.webp";
import cardio from "../assets/opt/w/ex-cardio.webp";
import press from "../assets/opt/w/ex-press.webp";
import dayFull from "../assets/opt/w/day-full.webp";
import dayUpper from "../assets/opt/w/day-upper.webp";
import planHero from "../assets/opt/w/plan-hero.webp";
import mChest from "../assets/opt/w/m-chest.webp";
import mShoulders from "../assets/opt/w/m-shoulders.webp";
import mTriceps from "../assets/opt/w/m-triceps.webp";
import mBack from "../assets/opt/w/m-back.webp";

export { benchVideo, planHero };

// Exercise name keywords → photo, primary muscles and a short how-to.
// Most specific first: "Back Squat" is a leg move and "Hanging Leg Raise" a core move.
const RULES = [
  { k: ["plank", "crunch", "core", "woodchop", "superman", "bear", "dead bug", "leg raise", "knee raise", "twist", "back extension"], img: back, muscles: ["Core"], how: "Brace as if bracing for a punch, keep the hips level and breathe behind the brace." },
  { k: ["squat", "lunge", "leg press", "step-up", "wall sit", "glute", "calf", "leg curl", "leg extension", "leg", "romanian", "rdl", "hamstring"], img: squat, muscles: ["Quads", "Glutes", "Hamstrings"], how: "Knees track over the toes, chest up, and push the floor away through the whole foot." },
  { k: ["bench", "chest press", "push-up", "pushup"], img: bench, muscles: ["Chest", "Shoulders", "Triceps"],
    how: "Lower the weight to mid-chest with elbows about 45°, then press up powerfully while keeping your shoulder blades squeezed." },
  { k: ["incline"], img: incline, muscles: ["Chest", "Shoulders"], how: "On a 30–45° bench, lower to the upper chest and press up and slightly in. Keep your feet planted." },
  { k: ["fly", "crossover", "pec deck"], img: fly, muscles: ["Chest"], how: "Keep a soft bend in the elbows and hug a wide arc. Squeeze the chest at the end; don't let the weight pull your shoulders forward." },
  { k: ["dip"], img: dips, muscles: ["Chest", "Triceps"], how: "Lean slightly forward, lower until the shoulders are just below the elbows, then push back up without shrugging." },
  { k: ["shoulder press", "overhead press", "military", "arnold", "pike"], img: shoulder, muscles: ["Shoulders", "Triceps"], how: "Brace your core, press straight overhead and finish with the weight over your mid-foot. Don't arch your lower back." },
  { k: ["lateral raise", "raise"], img: shoulder, muscles: ["Shoulders"], how: "Raise to shoulder height with a slight elbow bend, leading with the elbows. Control the way down." },
  { k: ["tricep", "pushdown", "skull", "extension"], img: dips, muscles: ["Triceps"], how: "Keep the elbows fixed and extend fully, squeezing the triceps at lockout." },
  { k: ["pull-up", "pullup", "chin", "pulldown", "lat "], img: pullup, muscles: ["Back", "Biceps"], how: "Pull your elbows down to your ribs and lead with your chest. Lower fully under control." },
  { k: ["row", "deadlift", "back"], img: back, muscles: ["Back", "Hamstrings"], how: "Keep a neutral spine and brace hard. Drive with the hips (deadlift) or pull to the lower ribs (rows)." },
  { k: ["curl", "bicep"], img: pullup, muscles: ["Biceps"], how: "Elbows stay by your sides. Curl up, squeeze, and lower slowly for 2–3 seconds." },
  { k: ["run", "bike", "row machine", "burpee", "jump", "climber", "cardio", "skipping", "swing"], img: cardio, muscles: ["Full body"], how: "Keep a steady pace you can control and breathe rhythmically. Stop if you feel dizzy or pain." },
];
const MUSCLE_IMG = { Chest: mChest, Shoulders: mShoulders, Triceps: mTriceps, Back: mBack };

export function exerciseInfo(name = "") {
  const n = ` ${name.toLowerCase()} `;
  const r = RULES.find((x) => x.k.some((k) => n.includes(k))) || { img: press, muscles: ["Full body"], how: "Move with control through the full range of motion. Stop if you feel sharp pain." };
  return { ...r, muscleImages: r.muscles.map((m) => ({ name: m, img: MUSCLE_IMG[m] })).filter((m) => m.img) };
}

export function dayImage(focus = "", i = 0) {
  const f = focus.toLowerCase();
  if (/push|chest|upper body/.test(f) && !/upper.*strength/.test(f)) return bench;
  if (/pull|back|bicep/.test(f)) return pullup;
  if (/leg|lower|squat|glute/.test(f)) return squat;
  if (/upper/.test(f)) return dayUpper;
  if (/cardio|condition|hiit/.test(f)) return cardio;
  return [dayFull, bench, squat, pullup, dayUpper][i % 5];
}

export const GOAL_PLAN = { lose: "FAT LOSS PLAN", gain: "MUSCLE GAIN PLAN", fitness: "FITNESS PLAN", strength: "STRENGTH PLAN", health: "HEALTHY HABITS PLAN", maintain: "BALANCED PLAN" };
export const LEVEL = { beginner: "Easy", intermediate: "Moderate", advanced: "Hard" };

// Rough calories for a strength session (MET 5 × kg × hours)
export const kcal = (minutes, kg) => Math.round(5 * (kg || 70) * (minutes / 60));
export const repTarget = (reps) => { const m = String(reps).match(/\d+/g); return m ? Number(m[m.length - 1]) : 10; };
