import { useEffect, useState } from "react";
import { deletePlan, getPlans } from "../api.js";
import PlanView from "./PlanView.jsx";

export default function MyPlans() {
  const [plans, setPlans] = useState(null);
  const [error, setError] = useState("");
  const [confirmId, setConfirmId] = useState(null);

  useEffect(() => {
    getPlans().then(setPlans).catch((err) => setError(err.message));
  }, []);

  async function remove(id) {
    if (confirmId !== id) { setConfirmId(id); return; }
    try {
      await deletePlan(id);
      setPlans((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      setError(err.message);
    }
    setConfirmId(null);
  }

  if (error) return <section className="card"><p className="error">{error}</p></section>;
  if (!plans) return <section className="card">Loading your plans…</section>;
  if (!plans.length) return <section className="card note">No saved plans yet. Generate one in the Workout Plan tab.</section>;

  return (
    <section className="card">
      {plans.map((p) => (
        <details key={p.id} className="saved">
          <summary>
            {p.plan.title}
            <small>{new Date(p.created_at).toLocaleDateString()} · {p.plan.days.length} days</small>
          </summary>
          <PlanView plan={p.plan} />
          <button type="button" onClick={() => remove(p.id)}>
            {confirmId === p.id ? "Tap again to delete" : "Delete plan"}
          </button>
        </details>
      ))}
    </section>
  );
}
