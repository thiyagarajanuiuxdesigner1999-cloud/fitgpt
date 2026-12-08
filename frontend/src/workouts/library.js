// Exercise library used to add or swap exercises in a plan (81).
// [name, muscle group, equipment, level]
const RAW = [
  ["Bench Press", "Chest", "Barbell", "Intermediate"],
  ["Incline Dumbbell Press", "Chest", "Dumbbells", "Beginner"],
  ["Push-up", "Chest", "Bodyweight", "Beginner"],
  ["Pec Deck Fly", "Chest", "Machine", "Beginner"],
  ["Cable Fly", "Chest", "Cable", "Beginner"],
  ["Decline Bench Press", "Chest", "Barbell", "Intermediate"],
  ["Dumbbell Fly", "Chest", "Dumbbells", "Beginner"],
  ["Chest Dips", "Chest", "Bodyweight", "Intermediate"],
  ["Machine Chest Press", "Chest", "Machine", "Beginner"],
  ["Pull-up", "Back", "Bodyweight", "Intermediate"],
  ["Lat Pulldown", "Back", "Cable", "Beginner"],
  ["Barbell Row", "Back", "Barbell", "Intermediate"],
  ["One-arm Dumbbell Row", "Back", "Dumbbells", "Beginner"],
  ["Seated Cable Row", "Back", "Cable", "Beginner"],
  ["Deadlift", "Back", "Barbell", "Advanced"],
  ["Inverted Row", "Back", "Bodyweight", "Beginner"],
  ["Back Extension", "Back", "Bodyweight", "Beginner"],
  ["Back Squat", "Legs", "Barbell", "Intermediate"],
  ["Goblet Squat", "Legs", "Dumbbells", "Beginner"],
  ["Leg Press", "Legs", "Machine", "Beginner"],
  ["Romanian Deadlift", "Legs", "Barbell", "Intermediate"],
  ["Walking Lunge", "Legs", "Dumbbells", "Beginner"],
  ["Bulgarian Split Squat", "Legs", "Dumbbells", "Intermediate"],
  ["Leg Curl", "Legs", "Machine", "Beginner"],
  ["Leg Extension", "Legs", "Machine", "Beginner"],
  ["Glute Bridge", "Legs", "Bodyweight", "Beginner"],
  ["Standing Calf Raise", "Legs", "Machine", "Beginner"],
  ["Overhead Press", "Shoulders", "Barbell", "Intermediate"],
  ["Dumbbell Shoulder Press", "Shoulders", "Dumbbells", "Beginner"],
  ["Lateral Raise", "Shoulders", "Dumbbells", "Beginner"],
  ["Arnold Press", "Shoulders", "Dumbbells", "Intermediate"],
  ["Face Pull", "Shoulders", "Cable", "Beginner"],
  ["Pike Push-up", "Shoulders", "Bodyweight", "Intermediate"],
  ["Barbell Curl", "Arms", "Barbell", "Beginner"],
  ["Dumbbell Bicep Curl", "Arms", "Dumbbells", "Beginner"],
  ["Hammer Curl", "Arms", "Dumbbells", "Beginner"],
  ["Tricep Pushdown", "Arms", "Cable", "Beginner"],
  ["Overhead Tricep Extension", "Arms", "Dumbbells", "Beginner"],
  ["Skull Crusher", "Arms", "Barbell", "Intermediate"],
  ["Bench Dips", "Arms", "Bodyweight", "Beginner"],
  ["Plank", "Core", "Bodyweight", "Beginner"],
  ["Crunch", "Core", "Bodyweight", "Beginner"],
  ["Hanging Knee Raise", "Core", "Bodyweight", "Intermediate"],
  ["Cable Woodchop", "Core", "Cable", "Intermediate"],
  ["Dead Bug", "Core", "Bodyweight", "Beginner"],
  ["Mountain Climber", "Cardio", "Bodyweight", "Beginner"],
  ["Burpee", "Cardio", "Bodyweight", "Intermediate"],
  ["Kettlebell Swing", "Cardio", "Kettlebell", "Intermediate"],
  ["Jump Rope", "Cardio", "Bodyweight", "Beginner"],
  ["Rowing Machine", "Cardio", "Machine", "Beginner"],
  ["Stationary Bike", "Cardio", "Machine", "Beginner"],
];

export const LIBRARY = RAW.map(([name, group, equip, level]) => ({ name, group, equip, level }));
export const GROUPS = ["All", "Chest", "Back", "Legs", "Shoulders", "Arms", "Core", "Cardio"];

export function searchLibrary(text = "", group = "All") {
  const q = text.trim().toLowerCase();
  return LIBRARY.filter((e) => (group === "All" || e.group === group)
    && (!q || `${e.name} ${e.group} ${e.equip}`.toLowerCase().includes(q)));
}

export const defaultsFor = (e) => (e.group === "Cardio" || e.group === "Core"
  ? { sets: 3, reps: e.group === "Cardio" ? "30-45 s" : "30 s", rest_seconds: 45 }
  : { sets: 3, reps: "8-12", rest_seconds: e.level === "Beginner" ? 60 : 90 });
