import { useEffect, useState } from "react";
import { deleteWeight, getProgress, logWeight } from "../api.js";

// Local date as YYYY-MM-DD (toISOString would give the UTC date)
function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const fmt = (day) => new Date(`${day}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" });

function Chart({ entries }) {
  if (entries.length < 2) return <p className="note">Log at least two days to see your trend chart.</p>;
  const W = 600, H = 220, P = 36;
  const ws = entries.map((e) => e.weight_kg);
  const min = Math.min(...ws) - 1, max = Math.max(...ws) + 1;
  const x = (i) => P + (i * (W - 2 * P)) / (entries.length - 1);
  const y = (w) => H - P - ((w - min) * (H - 2 * P)) / (max - min);
  const points = entries.map((e, i) => `${x(i)},${y(e.weight_kg)}`).join(" ");
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Weight trend chart">
      <line x1={P} y1={H - P} x2={W - P} y2={H - P} className="axis" />
      <text x={P} y={y(max - 1) - 8} className="tick">{(max - 1).toFixed(1)} kg</text>
      <text x={P} y={y(min + 1) + 18} className="tick">{(min + 1).toFixed(1)} kg</text>
      <polyline points={points} className="line" />
      {entries.map((e, i) => <circle key={e.id} cx={x(i)} cy={y(e.weight_kg)} r="4" className="dot" />)}
      <text x={P} y={H - 10} className="tick">{fmt(entries[0].day)}</text>
      <text x={W - P} y={H - 10} className="tick" textAnchor="end">{fmt(entries[entries.length - 1].day)}</text>
    </svg>
  );
}

export default function Progress({ profile, onLatestWeight }) {
  const [entries, setEntries] = useState(null);
  const [day, setDay] = useState(today());
  const [weight, setWeight] = useState(profile.weight_kg);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getProgress().then(setEntries).catch((err) => setError(err.message));
  }, []);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const saved = await logWeight(day, Number(weight));
      const next = [...(entries || []).filter((x) => x.id !== saved.id), saved].sort((a, b) => a.day.localeCompare(b.day));
      setEntries(next);
      if (next[next.length - 1].id === saved.id) onLatestWeight?.(saved.weight_kg);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(id) {
    try {
      await deleteWeight(id);
      setEntries((prev) => prev.filter((x) => x.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  const first = entries?.[0], last = entries?.[entries.length - 1];
  const change = first && last && entries.length > 1 ? Math.round((last.weight_kg - first.weight_kg) * 10) / 10 : null;

  return (
    <section className="card">
      <form className="grid" onSubmit={submit}>
        <label>Date<input type="date" value={day} max={today()} onChange={(e) => setDay(e.target.value)} required /></label>
        <label>Weight (kg)<input type="number" step="0.1" min="30" max="300" value={weight} onChange={(e) => setWeight(e.target.value)} required /></label>
        <button className="primary" type="submit" disabled={saving}>{saving ? "Saving…" : "Log weight"}</button>
      </form>
      {error && <p className="error">{error}</p>}
      {!entries ? <p className="note">Loading…</p> : (
        <>
          {change !== null && (
            <p className="change">
              <strong>{change > 0 ? "+" : ""}{change} kg</strong> since {fmt(first.day)}
            </p>
          )}
          <Chart entries={entries} />
          <ul className="entries">
            {[...entries].reverse().map((e) => (
              <li key={e.id}>
                <span>{fmt(e.day)}</span><strong>{e.weight_kg} kg</strong>
                <button className="link" type="button" onClick={() => remove(e.id)} aria-label={`Delete ${e.day}`}>Delete</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
