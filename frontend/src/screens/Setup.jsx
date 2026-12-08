import { useState } from "react";
import goalBg from "../assets/opt/goal-bg.webp";
import gLose from "../assets/opt/goal-lose.webp";
import gMuscle from "../assets/opt/goal-muscle.webp";
import gFitness from "../assets/opt/goal-fitness.webp";
import gStrength from "../assets/opt/goal-strength.webp";
import gHealth from "../assets/opt/goal-health.webp";
import check from "../assets/fig/icon-check-circle.svg";
import iconBack from "../assets/fig/icon-back.svg";
import chevron from "../assets/fig/icon-chevron-down.svg";
import marker from "../assets/fig/bmi-marker.svg";
import glowTR from "../assets/fig/glow-top-right.svg";
import glowBL from "../assets/fig/glow-bottom-left.svg";
import { saveProfile } from "../api.js";
import { goBack, navigate } from "../ui/router.js";
import "./setup.css";

export const DEFAULT_DRAFT = {
  goal: "gain", sex: "male", age: 25, height_cm: 170, weight_kg: 70, units: { height: "cm", weight: "kg" },
  location: "gym", days_per_week: 4, session_minutes: 45, experience: "beginner", equipment: ["dumbbells"],
};

function Steps({ step, children, bg }) {
  return (
    <main className="fg-screen setup">
      {bg ? <img className="setup__bg" src={bg} alt="" /> : (<>
        <img className="setup__glow setup__glow--tr" src={glowTR} alt="" />
        <img className="setup__glow setup__glow--bl" src={glowBL} alt="" />
      </>)}
      <header className="setup__top">
        <button className="fg-back setup__back" onClick={() => goBack("/setup/goal")} aria-label="Back"><img src={iconBack} alt="" width="24" height="24" /></button>
        <div className="setup__track" aria-hidden="true"><div style={{ width: `${step * 25}%` }} /></div>
        <span className="setup__count">{step} of 4</span>
      </header>
      {children}
    </main>
  );
}

const Title = ({ a, b, sub }) => (
  <div className="setup__title"><h1>{a}<br /><span>{b}</span></h1><p>{sub}</p></div>
);

// 11 Fitness goal
const GOALS = [
  { id: "lose", img: gLose, title: "Lose Fat", sub: "Reduce body fat and improve fitness" },
  { id: "gain", img: gMuscle, title: "Build Muscle", sub: "Build lean muscle and strength" },
  { id: "fitness", img: gFitness, title: "Improve Fitness", sub: "Boost endurance and overall fitness" },
  { id: "strength", img: gStrength, title: "Gain Strength", sub: "Build power and lifting performance" },
  { id: "health", img: gHealth, title: "General Health", sub: "Build healthy habits and wellness" },
];

export function GoalScreen({ draft, setDraft }) {
  return (
    <Steps step={1} bg={goalBg}>
      <section className="fg-content setup__body">
        <Title a="DEFINE YOUR" b="FITNESS GOAL" sub="Choose the goal that drives your transformation" />
        <div className="setup__list" role="radiogroup" aria-label="Fitness goal">
          {GOALS.map((g) => {
            const on = draft.goal === g.id;
            return (
              <button key={g.id} role="radio" aria-checked={on} className={`setup__goal${on ? " on" : ""}`} onClick={() => setDraft({ ...draft, goal: g.id })}>
                <img className="setup__thumb" src={g.img} alt="" />
                <span className="setup__goaltext"><strong>{g.title}</strong><small>{g.sub}</small></span>
                {on ? <img className="setup__radio" src={check} alt="" /> : <i className="setup__radio" />}
              </button>
            );
          })}
        </div>
        <p className="setup__hint">You can change your goal anytime in Settings.</p>
        <button className="fg-btn fg-btn--primary setup__cta" onClick={() => navigate("/setup/body")}>Continue</button>
      </section>
    </Steps>
  );
}

// 12 Profile ("Your body, your baseline")
const range = (a, b, step = 1) => Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, i) => a + i * step);
const ftLabel = (cm) => { const inch = Math.round(cm / 2.54); return `${Math.floor(inch / 12)}' ${inch % 12}"`; };
const BMI_MIN = 15, BMI_MAX = 35;

function Select({ value, onChange, children, label }) {
  return (
    <label className="setup__select">
      <select value={value} onChange={(e) => onChange(Number(e.target.value))} aria-label={label}>{children}</select>
      <img src={chevron} alt="" />
    </label>
  );
}

function UnitToggle({ value, options, onChange }) {
  return (
    <span className="setup__units" role="group">
      {options.map((o) => <button key={o} className={value === o ? "on" : ""} onClick={() => onChange(o)} aria-pressed={value === o}>{o}</button>)}
    </span>
  );
}

export function BodyScreen({ draft, setDraft }) {
  const set = (patch) => setDraft({ ...draft, ...patch });
  const units = draft.units;
  const bmi = draft.weight_kg / (draft.height_cm / 100) ** 2;
  const pos = Math.min(Math.max((bmi - BMI_MIN) / (BMI_MAX - BMI_MIN), 0), 1) * 100;
  return (
    <Steps step={2}>
      <section className="fg-content setup__body">
        <Title a="YOUR BODY" b="YOUR BASELINE" sub="Let's personalise your fitness experience." />
        <p className="setup__label">Gender</p>
        <div className="setup__row2">
          {[["male", "Male"], ["female", "Female"]].map(([v, l]) => (
            <button key={v} className={`setup__chip setup__chip--lg${draft.sex === v ? " on" : ""}`} onClick={() => set({ sex: v })} aria-pressed={draft.sex === v}>{l}</button>
          ))}
        </div>
        <p className="setup__label">Age</p>
        <Select label="Age" value={draft.age} onChange={(age) => set({ age })}>
          {range(16, 90).map((a) => <option key={a} value={a}>{a} years</option>)}
        </Select>
        <p className="setup__label setup__label--unit">Height
          <UnitToggle value={units.height} options={["cm", "ft"]} onChange={(h) => set({ units: { ...units, height: h } })} /></p>
        <Select label="Height" value={draft.height_cm} onChange={(height_cm) => set({ height_cm })}>
          {range(120, 230).map((c) => <option key={c} value={c}>{units.height === "cm" ? `${c} cm` : ftLabel(c)}</option>)}
        </Select>
        <p className="setup__label setup__label--unit">Weight
          <UnitToggle value={units.weight} options={["kg", "lb"]} onChange={(w) => set({ units: { ...units, weight: w } })} /></p>
        <Select label="Weight" value={draft.weight_kg} onChange={(weight_kg) => set({ weight_kg })}>
          {range(35, 200).map((k) => <option key={k} value={k}>{units.weight === "kg" ? `${k} kg` : `${Math.round(k * 2.2046)} lb`}</option>)}
        </Select>
        <div className="setup__bmi" aria-live="polite">
          <div><small>YOUR BMI</small><strong>{bmi.toFixed(1)}</strong></div>
          <div className="setup__bmiscale">
            <small>Updates as you edit</small>
            <div className="setup__scale"><i /><i /><i /><i /><img src={marker} alt="" style={{ left: `calc(${pos}% - 5px)` }} /></div>
          </div>
        </div>
        <button className="fg-btn fg-btn--primary setup__cta" onClick={() => navigate("/setup/training")}>Continue</button>
      </section>
    </Steps>
  );
}

// 13 Workout preferences
const EQUIPMENT = [["dumbbells", "Dumbbells"], ["barbell", "Barbell"], ["machines", "Machines"], ["bands", "Bands"], ["bodyweight", "Bodyweight"], ["kettlebell", "Kettlebell"]];
const activityFromDays = (d) => (d <= 2 ? "light" : d <= 4 ? "moderate" : "active");

export function TrainingScreen({ draft, setDraft, onDone }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (patch) => setDraft({ ...draft, ...patch });
  const toggle = (id) => set({ equipment: draft.equipment.includes(id) ? draft.equipment.filter((e) => e !== id) : [...draft.equipment, id] });
  const Pick = ({ k, v, label, cls = "" }) => (
    <button className={`setup__chip ${cls}${draft[k] === v ? " on" : ""}`} onClick={() => set({ [k]: v })} aria-pressed={draft[k] === v}>{label}</button>
  );

  async function finish() {
    setBusy(true);
    setError("");
    const { units, ...rest } = draft;
    try {
      const user = await saveProfile({ ...rest, activity: activityFromDays(draft.days_per_week) });
      try { localStorage.setItem("fitgpt-units", JSON.stringify(units)); } catch { /* optional */ }
      onDone(user);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Steps step={3}>
      <section className="fg-content setup__body">
        <Title a="TRAIN YOUR" b="WAY" sub="Tell us where, how often and how long you train." />
        <p className="setup__label">Where do you train?</p>
        <div className="setup__row3"><Pick k="location" v="gym" label="Gym" /><Pick k="location" v="home" label="Home" /><Pick k="location" v="both" label="Both" /></div>
        <p className="setup__label">Days per week</p>
        <div className="setup__row5">{[2, 3, 4, 5, 6].map((d) => <Pick key={d} k="days_per_week" v={d} label={d} cls="setup__chip--pill" />)}</div>
        <p className="setup__label">Session length</p>
        <div className="setup__row4">{[30, 45, 60, 90].map((m) => <Pick key={m} k="session_minutes" v={m} label={`${m} min`} cls="setup__chip--sm" />)}</div>
        <p className="setup__label">Experience level</p>
        <div className="setup__row3"><Pick k="experience" v="beginner" label="Beginner" /><Pick k="experience" v="intermediate" label="Intermediate" /><Pick k="experience" v="advanced" label="Advanced" /></div>
        <p className="setup__label">Available equipment</p>
        <div className="setup__tags">
          {EQUIPMENT.map(([id, l]) => {
            const on = draft.equipment.includes(id);
            return <button key={id} className={`setup__tag${on ? " on" : ""}`} onClick={() => toggle(id)} aria-pressed={on}>{on ? `✓  ${l}` : l}</button>;
          })}
        </div>
        <p className="setup__hint">FITGPT builds your weekly plan around these choices.</p>
        {error && <p className="fg-error" role="alert">{error}</p>}
        <button className="fg-btn fg-btn--primary setup__cta" onClick={finish} disabled={busy}>{busy ? "Saving…" : "Continue"}</button>
      </section>
    </Steps>
  );
}
