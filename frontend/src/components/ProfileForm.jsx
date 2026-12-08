export default function ProfileForm({ profile, onChange }) {
  const set = (key, numeric = false) => (e) =>
    onChange({ ...profile, [key]: numeric ? Number(e.target.value) : e.target.value });

  return (
    <details className="card profile" open>
      <summary>Your profile</summary>
      <div className="grid">
        <label>Age<input type="number" min="16" max="100" value={profile.age} onChange={set("age", true)} /></label>
        <label>Sex
          <select value={profile.sex} onChange={set("sex")}>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </label>
        <label>Height (cm)<input type="number" min="100" max="250" value={profile.height_cm} onChange={set("height_cm", true)} /></label>
        <label>Weight (kg)<input type="number" min="30" max="300" value={profile.weight_kg} onChange={set("weight_kg", true)} /></label>
        <label>Activity
          <select value={profile.activity} onChange={set("activity")}>
            <option value="sedentary">Sedentary</option>
            <option value="light">Light</option>
            <option value="moderate">Moderate</option>
            <option value="active">Active</option>
            <option value="very_active">Very active</option>
          </select>
        </label>
        <label>Goal
          <select value={profile.goal} onChange={set("goal")}>
            <option value="lose">Lose fat</option>
            <option value="maintain">Maintain</option>
            <option value="gain">Build muscle</option>
            <option value="fitness">Improve fitness</option>
            <option value="strength">Gain strength</option>
            <option value="health">General health</option>
          </select>
        </label>
      </div>
    </details>
  );
}
