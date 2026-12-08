// 43–49 Muscle Lab content. Images come from the Figma designs (assets/opt/ml).
import anatomy from "../assets/opt/ml/anatomy-front.webp";
import cardChest from "../assets/opt/ml/card-chest.webp";
import cardBack from "../assets/opt/ml/card-back.webp";
import cardLegs from "../assets/opt/ml/card-legs.webp";
import hChest from "../assets/opt/ml/hero-chest.webp";
import hBack from "../assets/opt/ml/hero-back.webp";
import hShoulders from "../assets/opt/ml/hero-shoulders.webp";
import hArms from "../assets/opt/ml/hero-arms.webp";
import hLegs from "../assets/opt/ml/hero-legs.webp";
import hCore from "../assets/opt/ml/hero-core.webp";
import c1 from "../assets/opt/ml/ex-chest-1.webp";
import c2 from "../assets/opt/ml/ex-chest-2.webp";
import c3 from "../assets/opt/ml/ex-chest-3.webp";
import b1 from "../assets/opt/ml/ex-back-1.webp";
import b2 from "../assets/opt/ml/ex-back-2.webp";
import b3 from "../assets/opt/ml/ex-back-3.webp";
import s1 from "../assets/opt/ml/ex-shoulders-1.webp";
import s2 from "../assets/opt/ml/ex-shoulders-2.webp";
import s3 from "../assets/opt/ml/ex-shoulders-3.webp";
import a1 from "../assets/opt/ml/ex-arms-1.webp";
import a2 from "../assets/opt/ml/ex-arms-2.webp";
import a3 from "../assets/opt/ml/ex-arms-3.webp";
import l1 from "../assets/opt/ml/ex-legs-1.webp";
import l2 from "../assets/opt/ml/ex-legs-2.webp";
import l3 from "../assets/opt/ml/ex-legs-3.webp";
import k1 from "../assets/opt/ml/ex-core-1.webp";
import k2 from "../assets/opt/ml/ex-core-2.webp";
import k3 from "../assets/opt/ml/ex-core-3.webp";

export { anatomy };

// `baked`: the card image already shows the exercise name, so no text is drawn over it.
// `how`: one-line cue shown when an exercise is opened. `workout`: the "Start Workout" session.
export const MUSCLES = {
  chest: {
    title: "Chest", lib: "Chest", hero: hChest, card: cardChest, cardSub: "Pectoralis Major & Minor", view: "front",
    sub: "Explore chest anatomy, key functions and exercises.",
    overview: "Supports pushing movements and upper-body strength.",
    functions: ["Pushing strength", "Shoulder movement", "Upper-body power"],
    exercises: [
      { name: "Barbell Bench Press", tag: "Chest • Strength", img: c1, how: "Lower the bar to mid-chest with elbows about 45°, then press up while keeping your shoulder blades squeezed." },
      { name: "Incline Dumbbell Press", tag: "Upper Chest • Hypertrophy", img: c2, how: "On a 30–45° bench, lower to the upper chest and press up and slightly in. Keep your feet planted." },
      { name: "Machine Chest Fly", tag: "Chest • Isolation", img: c3, how: "Keep a soft bend in the elbows and squeeze the handles together. Control the way back." },
    ],
    training: "Build chest strength and muscle definition.",
    tips: ["Retract your shoulder blades before every press — it protects the shoulders and loads the chest.", "Use a full range: touch the chest on presses, stretch fully on flyes.", "Train chest 2× a week with 10–20 hard sets in total.", "Add weight or reps each week; write your numbers down."],
    workout: [["Bench Press", 4, "6-10", 120], ["Incline Dumbbell Press", 3, "8-12", 90], ["Cable Fly", 3, "12-15", 60], ["Push-up", 2, "Max", 60]],
  },
  back: {
    title: "Back", lib: "Back", hero: hBack, card: cardBack, cardSub: "Lat, Trap & More", view: "back",
    sub: "Explore back anatomy, key functions and exercises.",
    overview: "Lats, traps and rhomboids help pull, stabilise the shoulders and support posture.",
    functions: ["Pulling strength", "Posture and stability", "Spinal support"],
    exercises: [
      { name: "Lat Pulldown", tag: "Latissimus dorsi", img: b1, how: "Pull the bar to your upper chest, driving the elbows down to your ribs. Don't lean back too far." },
      { name: "Barbell Bent Over Row", tag: "Back Thickness", img: b2, how: "Hinge to about 45°, brace, and pull the bar to your lower ribs. Keep your spine neutral." },
      { name: "Seated Cable Row", tag: "Mid Back & Rhomboids", img: b3, how: "Sit tall, pull the handle to your stomach and squeeze your shoulder blades together." },
    ],
    training: "Build a broader and stronger back.",
    tips: ["Think “elbows down and back” instead of pulling with your hands.", "Pause for a second at the top of each rep to feel the squeeze.", "Pair vertical pulls (pulldowns) with horizontal pulls (rows).", "Use straps on heavy sets if your grip gives out first."],
    workout: [["Lat Pulldown", 4, "8-12", 90], ["Barbell Row", 3, "6-10", 120], ["Seated Cable Row", 3, "10-12", 90], ["Face Pull", 2, "15", 60]],
  },
  shoulders: {
    title: "Shoulders", heading: "Shoulder", lib: "Shoulders", hero: hShoulders, card: s1, cardSub: "Front, Side & Rear Delts", view: "front",
    sub: "Explore shoulder anatomy, key functions and exercises.",
    overview: "Three deltoid heads — anterior, lateral and posterior — support shoulder movement.",
    functions: ["Lifting and pushing", "Joint stability", "Multi-plane control"],
    exercises: [
      { name: "Dumbbell Shoulder Press", tag: "Anterior Deltoid", img: s1, how: "Brace your core and press straight overhead. Don't arch your lower back." },
      { name: "Lateral Raise", tag: "Lateral Deltoid", img: s2, how: "Raise to shoulder height, leading with the elbows. Lower slowly." },
      { name: "Reverse Fly", tag: "Posterior Deltoid", img: s3, how: "Hinge forward, keep a soft elbow and open the arms wide. Squeeze the rear shoulders." },
    ],
    training: "Build stronger, wider shoulders.",
    tips: ["Side and rear delts respond well to lighter weights and 12–20 reps.", "Stop presses if you feel pinching at the top of the shoulder.", "Warm up with band pull-aparts and light raises.", "Don't swing on raises — slow the lowering phase."],
    workout: [["Dumbbell Shoulder Press", 4, "8-12", 90], ["Lateral Raise", 3, "12-15", 60], ["Face Pull", 3, "15", 60], ["Arnold Press", 2, "10", 90]],
  },
  arms: {
    title: "Arms", lib: "Arms", hero: hArms, card: a1, cardSub: "Biceps & Triceps", view: "front",
    sub: "Explore arm muscles, key functions and effective exercises.",
    overview: "Biceps bend the elbow and support pulling. Triceps straighten the elbow and power pushing.",
    functions: ["Elbow flexion", "Elbow extension", "Pulling and pushing"],
    exercises: [
      { name: "Biceps Curl", tag: "Biceps Brachii", img: a1, baked: true, how: "Keep your elbows by your sides. Curl up, squeeze, and lower slowly for 2–3 seconds." },
      { name: "Triceps Pushdown", tag: "Triceps Brachii", img: a2, baked: true, how: "Pin your elbows to your sides and push down until your arms are straight." },
      { name: "Hammer Curl", tag: "Brachialis & Brachioradialis", img: a3, baked: true, how: "Hold the dumbbells with palms facing in and curl without swinging." },
    ],
    training: "Build stronger, more defined arms.",
    tips: ["Triceps make up about two-thirds of the upper arm — train them as hard as biceps.", "Use a full stretch at the bottom of every curl.", "Keep elbows still; moving them shifts work to the shoulders.", "2–3 arm exercises after a back or chest day is plenty."],
    workout: [["Dumbbell Bicep Curl", 3, "10-12", 60], ["Tricep Pushdown", 3, "10-12", 60], ["Hammer Curl", 3, "10-12", 60], ["Overhead Tricep Extension", 3, "10-12", 60]],
  },
  legs: {
    title: "Legs", lib: "Legs", hero: hLegs, card: cardLegs, cardSub: "Quads, Hamstrings & Calves", view: "both",
    sub: "Explore leg muscles, key functions and effective exercises.",
    overview: "The quadriceps, hamstrings, glutes and calves work together to support strength, stability and lower-body movement.",
    functions: ["Lower-body strength", "Athletic performance", "Posture and balance"],
    exercises: [
      { name: "Squat", tag: "Quadriceps • Glutes", img: l1, baked: true, how: "Feet shoulder-width, chest up, knees tracking over your toes. Sit down between your heels." },
      { name: "Romanian Deadlift", tag: "Hamstrings • Glutes", img: l2, baked: true, how: "Soft knees, push the hips back and lower the bar along your legs until you feel the hamstrings stretch." },
      { name: "Leg Press", tag: "Quads • Glutes • Hamstrings", img: l3, baked: true, how: "Lower until your knees reach about 90° without your lower back lifting off the pad." },
    ],
    training: "Build stronger, more powerful legs.",
    tips: ["Squat depth: go as low as you can while keeping a neutral spine.", "Train hamstrings with both hinges (RDLs) and curls.", "Calves need high reps and a pause at the bottom.", "Leave 1–2 reps in reserve on heavy squats and deadlifts."],
    workout: [["Back Squat", 4, "6-10", 120], ["Romanian Deadlift", 3, "8-10", 120], ["Leg Press", 3, "10-12", 90], ["Standing Calf Raise", 3, "12-15", 60]],
  },
  core: {
    title: "Core", lib: "Core", hero: hCore, card: k1, cardSub: "Abs, Obliques & Deep Core", view: "front",
    sub: "Explore your core muscles, key functions and effective exercises.",
    overview: "Rectus abdominis, obliques and deep core muscles stabilize your trunk, support posture and control movement.",
    functions: ["Trunk stability", "Spinal support", "Balance & control"],
    exercises: [
      { name: "Plank", tag: "Core Stabilizers", img: k1, baked: true, how: "Elbows under shoulders, squeeze glutes and keep a straight line from head to heels." },
      { name: "Russian Twist", tag: "Obliques", img: k2, baked: true, how: "Lean back slightly with a long spine and rotate from the ribs, not just the arms." },
      { name: "Hanging Leg Raise", tag: "Lower Abs", img: k3, baked: true, how: "Hang still, then curl the pelvis up to lift the legs. Lower slowly without swinging." },
    ],
    training: "Build a stronger, more stable core.",
    tips: ["Brace like you're about to be punched, then breathe behind the brace.", "Quality over quantity: slow, controlled reps beat fast crunches.", "Anti-rotation work (woodchops, Pallof press) protects your lower back.", "Visible abs come from low body fat, so nutrition matters most."],
    workout: [["Plank", 3, "30-45 s", 45], ["Hanging Knee Raise", 3, "10-12", 60], ["Cable Woodchop", 3, "10 each side", 45], ["Dead Bug", 2, "8 each side", 45]],
  },
};

export const ORDER = ["chest", "back", "shoulders", "arms", "core", "legs"];
export const BACK_VIEW = ["back", "shoulders", "arms", "legs"];

export const quickSession = (key) => {
  const m = MUSCLES[key];
  if (!m) return null;
  return { day: "Muscle Lab", focus: `${m.title} workout`, exercises: m.workout.map(([name, sets, reps, rest]) => ({ name, sets, reps, rest_seconds: rest })) };
};

export const HOW_IT_WORKS = [
  ["Muscles pull, they never push", "A muscle shortens to move a bone. Pushing happens when muscles on the other side of a joint pull."],
  ["Lifting and lowering", "Muscles work when the weight goes up and when it comes down. Lowering slowly (2–3 s) builds strength and control."],
  ["Pairs work together", "When biceps bend the elbow, triceps relax — and swap roles to straighten it. Training both sides keeps joints balanced."],
  ["Growth happens in recovery", "Training creates the signal; sleep, protein and rest days are when muscle is rebuilt stronger."],
];

export const LEARN = [
  ["Progressive overload", "Add a little weight, a rep or a set over time. Small, steady increases beat big jumps."],
  ["Hard sets count", "Finish most sets 1–3 reps short of failure. 10–20 hard sets per muscle a week builds muscle well."],
  ["Warm up first", "5 minutes of light cardio, then 1–2 lighter sets of your first exercise."],
  ["Recover", "Sleep 7–9 hours and eat about 1.6–2.2 g of protein per kg of body weight a day."],
  ["Pain isn't gain", "Muscle burn is fine; sharp or joint pain is not. Stop and use “Report pain” to adjust your plan."],
];
