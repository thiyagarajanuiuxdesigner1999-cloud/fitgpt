import { useEffect, useState } from "react";
import { getMetrics } from "../api.js";

export default function Calculator({ profile }) {
  const [metrics, setMetrics] = useState(null);
  const [error, setError] = useState("");

  // Recalculate whenever the profile changes (debounced)
  useEffect(() => {
    const id = setTimeout(() => {
      getMetrics(profile).then((m) => { setMetrics(m); setError(""); })
        .catch((err) => setError(err.message));
    }, 300);
    return () => clearTimeout(id);
  }, [profile]);

  if (error) return <section className="card"><p className="error">Check your profile values: {error}</p></section>;
  if (!metrics) return <section className="card">Calculating…</section>;

  const stats = [
    ["BMI", `${metrics.bmi}`, metrics.bmi_category],
    ["BMR", `${metrics.bmr} kcal`, "at rest"],
    ["Maintenance", `${metrics.tdee} kcal`, "per day"],
    ["Target", `${metrics.target_calories} kcal`, `for your goal`],
    ["Protein", `${metrics.protein_g} g`, "per day"],
    ["Water", `${metrics.water_l} L`, "per day"],
  ];

  return (
    <section className="card">
      <div className="stats">
        {stats.map(([label, value, sub]) => (
          <div key={label} className="stat">
            <span className="label">{label}</span>
            <strong>{value}</strong>
            <span className="sub">{sub}</span>
          </div>
        ))}
      </div>
      <p className="note">Estimates use the Mifflin-St Jeor formula. Updates live as you edit your profile.</p>
    </section>
  );
}
