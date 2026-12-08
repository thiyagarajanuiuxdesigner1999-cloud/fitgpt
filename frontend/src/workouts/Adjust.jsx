import { useState } from "react";
import { goBack, navigate } from "../ui/router.js";
import { Header, usePlan } from "./Workouts.jsx";
import { AREAS, adjustForPain, clearPain, mobilityFor, readPain, savePain } from "./adjust.js";
import { scheduleOf, weekday } from "./settings.js";
import "./workouts.css";
import "../musclelab/musclelab.css";

const QUICK = "fitgpt-quick-session";
export const setQuick = (day) => { try { sessionStorage.setItem(QUICK, JSON.stringify(day)); } catch { /* optional */ } };
export const getQuick = () => { try { return JSON.parse(sessionStorage.getItem(QUICK)); } catch { return null; } };

/** Today's planned day index, or the next one this week, or 0. */
export function todayIndex(plan) {
  const sched = scheduleOf(plan); const wd = weekday(new Date());
  const i = sched.indexOf(wd); if (i >= 0) return i;
  const next = sched.map((d, k) => [((d - wd + 7) % 7), k]).sort((a, b) => a[0] - b[0])[0];
  return next ? next[1] : 0;
}
const minutesOf = (day) => Math.max(10, Math.round(day.exercises.reduce((s, e) => s + (Number(e.sets) || 1) * (45 + (e.rest_seconds || 0)), 0) / 60) + 5);

// ---------- 41 Pain or injury ----------
export function PainScreen({ dayIndex }) {
  const prev = readPain();
  const [area, setArea] = useState(prev?.area || "");
  const [sev, setSev] = useState(prev?.severity || "moderate");
  const severe = sev === "severe";
  const back = () => goBack(dayIndex != null ? `/plan/day/${dayIndex}` : "/plan");
  function go() {
    savePain(area, sev);
    navigate(`/plan/change?reason=pain${dayIndex != null ? `&day=${dayIndex}` : ""}`);
  }
  return (
    <main className="fg-screen wk pa">
      <Header onBack={back} />
      <h1 className="fg-h1">Pain or injury</h1>
      <p className="wk__sub">Tell us before you train</p>
      <div className={`pa__warn${severe ? " pa__warn--danger" : ""}`} role={severe ? "alert" : undefined}>
        <strong>Stop if it is severe</strong>
        <p>Chest pain, fainting or trouble breathing needs urgent medical help. Call your local emergency number (112 in India).</p>
      </div>
      <h2 className="wk__label">WHERE DOES IT HURT?</h2>
      <div className="wk__chips pa__areas" role="radiogroup" aria-label="Where does it hurt">
        {AREAS.map((a) => <button key={a} role="radio" aria-checked={area === a} className={area === a ? "on" : ""} onClick={() => setArea(a)}>{a}</button>)}
      </div>
      <h2 className="wk__label">HOW BAD IS IT?</h2>
      <div className="wk__chips pa__sev" role="radiogroup" aria-label="How bad is it">
        {[["mild", "Mild"], ["moderate", "Moderate"], ["severe", "Severe"]].map(([k, v]) => <button key={k} role="radio" aria-checked={sev === k} className={sev === k ? "on" : ""} onClick={() => setSev(k)}>{v}</button>)}
      </div>
      <div className="pa__note">
        <strong>What happens next</strong>
        <p>{severe
          ? "Skip training that loads this area today. We'll suggest light mobility instead. Please see a doctor or physiotherapist, especially if it's swelling, numb or getting worse."
          : `Exercises that load ${area ? `your ${area.toLowerCase()}` : "this area"} are paused for 7 days and swapped for safer ones. See a doctor or physiotherapist if pain continues.`}</p>
      </div>
      <button className="fg-btn fg-btn--primary ml__cta" disabled={!area} onClick={go}>{severe ? "Show a safer session" : "Pause these exercises"}</button>
      <button className="fg-btn fg-btn--outline" onClick={back}>Cancel</button>
      {prev && <button className="wk__textbtn" onClick={() => { clearPain(); back(); }}>I'm pain-free now — clear the {prev.area.toLowerCase()} report</button>}
    </main>
  );
}

// ---------- 42 Suggested change ----------
export function PlanChangeScreen({ reason, dayIndex }) {
  const [{ loading, plan }] = usePlan();
  const pain = reason === "pain" ? readPain() : null;
  if (loading) return <main className="fg-screen wk"><Header onBack={() => goBack("/plan")} /><p className="fg-sub">Loading…</p></main>;
  const days = plan?.plan?.days || [];
  const i = dayIndex != null && days[dayIndex] ? dayIndex : todayIndex(plan?.plan);
  const day = days[i];
  if (!day) return <main className="fg-screen wk"><Header onBack={() => goBack("/plan")} /><p className="fg-sub">Create a plan first, then we can adjust a session for you.</p>
    <button className="fg-btn fg-btn--primary" onClick={() => navigate("/plan")}>Go to my plan</button></main>;

  let suggested; let why; let changes = [];
  if (pain && pain.severity !== "severe") {
    const r = adjustForPain(day, pain.area); suggested = r.day; changes = r.changes;
    why = changes.length ? `These moves load your ${pain.area.toLowerCase()}. Safer swaps keep the session going while it settles.` : `Nothing in this session loads your ${pain.area.toLowerCase()}, so you can train as planned. Stop if pain increases.`;
  } else {
    suggested = mobilityFor(pain?.area);
    why = pain ? "With severe pain, rest the area. Gentle mobility keeps you moving without load. Please get it checked." : "A lighter session keeps your streak without adding heavy load. Train hard again tomorrow.";
  }
  const noChange = pain && pain.severity !== "severe" && !changes.length;
  const accept = () => { setQuick(suggested); navigate("/plan/quick/go"); };
  return (
    <main className="fg-screen wk pa">
      <Header onBack={() => goBack("/plan")} />
      <h1 className="fg-h1">Suggested change</h1>
      <p className="wk__sub">{pain ? `You reported ${pain.severity} ${pain.area.toLowerCase()} pain` : "You said you feel tired today"}</p>
      <div className="pa__cmp">
        <div><span><strong>Current: {day.focus || day.day}</strong><small>{plan.plan.minutes || minutesOf(day)} min · {day.exercises.length} exercises</small></span></div>
        {!noChange && <div><span><strong>Suggested: {suggested.focus}</strong><small>{minutesOf(suggested)} min · {suggested.focus === "Light mobility" ? "Easy" : "Moderate"} · {suggested.exercises.length} exercises</small></span><em>New</em></div>}
      </div>
      {changes.length > 0 && (
        <div className="pa__note"><strong>Swaps</strong>
          <ul>{changes.map((c) => <li key={c.from}><s>{c.from}</s> → {c.to || "skipped"}</li>)}</ul></div>
      )}
      <div className="pa__warn pa__why"><strong>Why</strong><p>{why}</p></div>
      <button className="fg-btn fg-btn--primary ml__cta" onClick={noChange ? () => navigate(`/plan/day/${i}/go`) : accept}>{noChange ? "Start my workout" : "Accept change"}</button>
      <button className="fg-btn fg-btn--outline" onClick={() => navigate(`/plan/day/${i}`)}>Keep my plan</button>
    </main>
  );
}
