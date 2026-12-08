import { useState } from "react";
import { createPlan } from "../api.js";
import PlanView from "./PlanView.jsx";

export default function PlanGenerator({ profile, onSaved }) {
  const [options, setOptions] = useState({
    days_per_week: 3, minutes_per_session: 45, equipment: "none", experience: "beginner",
  });
  const [saved, setSaved] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (key, numeric = false) => (e) =>
    setOptions({ ...options, [key]: numeric ? Number(e.target.value) : e.target.value });

  async function generate() {
    setLoading(true);
    setError("");
    try {
      const res = await createPlan({ profile, ...options });
      setSaved(res);
      onSaved?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="card">
      <div className="grid">
        <label>Days / week<input type="number" min="1" max="7" value={options.days_per_week} onChange={set("days_per_week", true)} /></label>
        <label>Minutes / session<input type="number" min="15" max="120" step="5" value={options.minutes_per_session} onChange={set("minutes_per_session", true)} /></label>
        <label>Equipment
          <select value={options.equipment} onChange={set("equipment")}>
            <option value="none">None (home)</option>
            <option value="dumbbells">Dumbbells</option>
            <option value="full_gym">Full gym</option>
          </select>
        </label>
        <label>Experience
          <select value={options.experience} onChange={set("experience")}>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </label>
      </div>
      <button className="primary" onClick={generate} disabled={loading}>
        {loading ? "Generating…" : "Generate my plan"}
      </button>
      {error && <p className="error">{error}</p>}
      {saved && (
        <>
          <h2 className="plan-title">{saved.plan.title}</h2>
          <p className="note">Saved to My Plans.</p>
          <PlanView plan={saved.plan} />
        </>
      )}
    </section>
  );
}
