import { useEffect, useMemo, useState } from "react";
import hero from "../assets/opt/as/hero.webp";
import icMeasure from "../assets/opt/as/icon-measure.webp";
import icComp from "../assets/opt/as/icon-composition.webp";
import icFit from "../assets/opt/as/icon-fitness.webp";
import icFat from "../assets/opt/as/icon-bodyfat.webp";
import icMuscle from "../assets/opt/as/icon-muscle.webp";
import icBmi from "../assets/opt/as/icon-bmi.webp";
import iconBack from "../assets/fig/icon-back.svg";
import logo from "../assets/opt/logo-small.webp";
import { createPlan, saveMeasurement } from "../api.js";
import { EQUIP } from "../workouts/Workouts.jsx";
import { goBack, navigate } from "../ui/router.js";
import { FITNESS_QUESTIONS, assess, saveAssessment } from "./score.js";
import "../screens/setup.css";
import "./assess.css";

const DRAFT = "fitgpt-assess-draft";
const NOTIF_ASK = "fitgpt-notif-ask";
function useDraft() {
  const [d, setD] = useState(() => {
    try { return { measure: {}, bodyFatOverride: "", answers: {}, ...JSON.parse(sessionStorage.getItem(DRAFT) || "{}") }; }
    catch { return { measure: {}, bodyFatOverride: "", answers: {} }; }
  });
  const set = (patch) => setD((cur) => {
    const next = { ...cur, ...patch };
    try { sessionStorage.setItem(DRAFT, JSON.stringify(next)); } catch { /* optional */ }
    return next;
  });
  return [d, set];
}

function Top({ step, of, back }) {
  return (
    <header className="setup__top">
      <button className="fg-back setup__back" onClick={() => goBack(back)} aria-label="Back"><img src={iconBack} alt="" width="24" height="24" /></button>
      {step ? (<>
        <div className="setup__track" aria-hidden="true"><div style={{ width: `${(step / of) * 100}%` }} /></div>
        <span className="setup__count">{step} of {of}</span>
      </>) : <span style={{ flex: 1 }} />}
    </header>
  );
}

const STEPS = [
  { icon: icMeasure, title: "Body Measurements", sub: "Chest, waist, hips and limbs" },
  { icon: icComp, title: "Body Composition", sub: "Body fat and muscle mass" },
  { icon: icFit, title: "Fitness Level", sub: "Strength, stamina and mobility" },
];

// 14 Assessment intro
export function AssessIntro() {
  return (
    <main className="fg-screen setup as">
      <Top step={4} of={4} back="/" />
      <section className="fg-content setup__body">
        <div className="setup__title"><h1>UNDERSTAND<br /><span>YOUR BODY.</span></h1><p>A quick 3-step check to build your fitness profile.</p></div>
        <img className="as__hero" src={hero} alt="" />
        <div className="as__steps">
          {STEPS.map((s, i) => (
            <button key={s.title} className="as__step" onClick={() => navigate(`/assess/${i + 1}`)}>
              <span className="as__stepicon"><img src={s.icon} alt="" /></span>
              <span className="as__steptext"><strong>{s.title}</strong><small>{s.sub}</small></span>
              <span className="as__min">1 min</span>
            </button>
          ))}
        </div>
        <button className="fg-btn fg-btn--primary setup__cta" onClick={() => navigate("/assess/1")}>Start Assessment</button>
        <button className="as__skip" onClick={() => navigate("/assess/building")}>Skip for now</button>
      </section>
    </main>
  );
}

function Num({ label, value, onChange, hint }) {
  return (
    <label className="as__num">
      <span>{label}{hint && <small> {hint}</small>}</span>
      <span className="as__numfield">
        <input inputMode="decimal" type="number" min="0" step="0.5" value={value ?? ""} placeholder="–"
          onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))} />
        <em>cm</em>
      </span>
    </label>
  );
}

// Step 1: tape measurements
export function AssessMeasure({ profile }) {
  const [d, set] = useDraft();
  const m = d.measure;
  const put = (k) => (v) => set({ measure: { ...m, [k]: v } });
  const female = profile?.sex === "female";
  const ready = m.waist && m.neck && (!female || m.hips);
  return (
    <main className="fg-screen setup as">
      <Top step={1} of={3} back="/assess" />
      <section className="fg-content setup__body">
        <div className="setup__title"><h1>BODY<br /><span>MEASUREMENTS</span></h1><p>Use a soft tape, measure relaxed, and keep it level.</p></div>
        <div className="as__grid">
          <Num label="Waist" hint="at the navel" value={m.waist} onChange={put("waist")} />
          <Num label="Neck" hint="below the Adam's apple" value={m.neck} onChange={put("neck")} />
          <Num label="Hips" hint={female ? "widest point" : "optional"} value={m.hips} onChange={put("hips")} />
          <Num label="Chest" hint="optional" value={m.chest} onChange={put("chest")} />
          <Num label="Arm" hint="optional" value={m.arm} onChange={put("arm")} />
          <Num label="Thigh" hint="optional" value={m.thigh} onChange={put("thigh")} />
        </div>
        <p className="setup__hint">{female ? "Waist, neck and hips" : "Waist and neck"} let FITGPT estimate your body fat.</p>
        <button className="fg-btn fg-btn--primary setup__cta" onClick={() => navigate("/assess/2")}>{ready ? "Continue" : "Skip measurements"}</button>
      </section>
    </main>
  );
}

// Step 2: body composition (tape estimate, or a known number from a scale)
export function AssessComposition({ profile }) {
  const [d, set] = useDraft();
  const r = useMemo(() => assess(profile, d), [profile, d]);
  return (
    <main className="fg-screen setup as">
      <Top step={2} of={3} back="/assess/1" />
      <section className="fg-content setup__body">
        <div className="setup__title"><h1>BODY<br /><span>COMPOSITION</span></h1><p>Your body fat and muscle mass, estimated from your numbers.</p></div>
        <div className="as__estimate">
          <div><small>BODY FAT</small><strong>{r.navy != null ? `${r.navy}%` : "–"}</strong><em>{r.navy != null ? "Tape estimate" : "Add waist and neck to estimate"}</em></div>
          <div><small>MUSCLE MASS</small><strong>{r.muscle != null ? `${r.muscle} kg` : "–"}</strong><em>Estimated</em></div>
        </div>
        <p className="setup__label">Know your body fat from a smart scale or scan?</p>
        <label className="as__num as__num--wide">
          <span>Body fat <small>optional</small></span>
          <span className="as__numfield">
            <input inputMode="decimal" type="number" min="3" max="60" step="0.1" value={d.bodyFatOverride} placeholder={r.navy != null ? String(r.navy) : "–"}
              onChange={(e) => set({ bodyFatOverride: e.target.value })} />
            <em>%</em>
          </span>
        </label>
        <p className="setup__hint">Tape estimates are usually within 3–4% of a lab scan.</p>
        <button className="fg-btn fg-btn--primary setup__cta" onClick={() => navigate("/assess/3")}>Continue</button>
      </section>
    </main>
  );
}

// Step 3: fitness level
export function AssessFitness() {
  const [d, set] = useDraft();
  const done = FITNESS_QUESTIONS.every((q) => Number.isInteger(d.answers[q.id]));
  return (
    <main className="fg-screen setup as">
      <Top step={3} of={3} back="/assess/2" />
      <section className="fg-content setup__body">
        <div className="setup__title"><h1>FITNESS<br /><span>LEVEL</span></h1><p>Answer honestly; this sets where your plan starts.</p></div>
        {FITNESS_QUESTIONS.map((q) => (
          <div key={q.id} role="radiogroup" aria-label={q.q}>
            <p className="setup__label">{q.q}</p>
            <div className="setup__row4">
              {q.options.map((o, i) => (
                <button key={o} className={`setup__chip setup__chip--sm as__opt${d.answers[q.id] === i ? " on" : ""}`} aria-pressed={d.answers[q.id] === i}
                  onClick={() => set({ answers: { ...d.answers, [q.id]: i } })}>{o}</button>
              ))}
            </div>
          </div>
        ))}
        <button className="fg-btn fg-btn--primary setup__cta" disabled={!done} onClick={() => navigate("/assess/results")}>See my results</button>
      </section>
    </main>
  );
}

function Ring({ value }) {
  const R = 46, C = 2 * Math.PI * R;
  return (
    <div className="as__ring">
      <svg viewBox="0 0 104 104" width="104" height="104" aria-hidden="true">
        <defs><linearGradient id="asg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffa033" /><stop offset="1" stopColor="#ff6b00" /></linearGradient></defs>
        <circle cx="52" cy="52" r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
        <circle cx="52" cy="52" r={R} fill="none" stroke="url(#asg)" strokeWidth="8" strokeLinecap="round"
          strokeDasharray={`${(C * value) / 100} ${C}`} transform="rotate(-90 52 52)" />
      </svg>
      <span><strong>{value}</strong><small>/ 100</small></span>
    </div>
  );
}

// 15 Assessment results
export function AssessResults({ profile }) {
  const [d] = useDraft();
  const r = useMemo(() => assess(profile, d), [profile, d]);
  useEffect(() => {
    saveAssessment({ ...r, measure: d.measure, answers: d.answers });
    const { waist, neck, hips, chest, arm, thigh } = d.measure;
    const body = { waist_cm: waist, neck_cm: neck, hips_cm: hips, chest_cm: chest, arm_cm: arm, thigh_cm: thigh };
    if (Object.values(body).some((v) => v)) saveMeasurement({ day: new Date().toLocaleDateString("en-CA"), ...body }).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const retake = () => { try { sessionStorage.removeItem(DRAFT); } catch { /* optional */ } navigate("/assess/1"); };
  const tiles = [
    [icFat, "BODY FAT", r.bodyFat != null ? `${r.bodyFat}%` : "–"],
    [icMuscle, "MUSCLE MASS", r.muscle != null ? `${r.muscle} kg` : "–"],
    [icBmi, "BMI", r.bmi ?? "–"],
  ];
  return (
    <main className="fg-screen setup as as--results">
      <i className="as__glow" aria-hidden="true" />
      <Top back="/assess/3" />
      <section className="fg-content setup__body">
        <div className="setup__title"><h1>YOUR BODY.<br /><span>YOUR RESULTS.</span></h1><p>Your assessment is ready. Here's where you stand.</p></div>
        <div className="as__score">
          <Ring value={r.score} />
          <div>
            <p className="as__scorehead"><small>FITNESS SCORE</small><b>{r.tag}</b></p>
            <h2>{r.title}</h2>
            <p>Your baseline score. We'll track it as you train.</p>
          </div>
        </div>
        <div className="as__tiles">
          {tiles.map(([ic, l, v]) => (
            <div key={l} className="as__tile"><img src={ic} alt="" /><small>{l}</small><strong>{v}</strong></div>
          ))}
        </div>
        <div className="as__insight">
          <small>✦ AI INSIGHT</small>
          <h3>{r.insight.title}</h3>
          <p>{r.insight.text}</p>
        </div>
        <button className="fg-btn fg-btn--primary setup__cta" onClick={() => navigate("/assess/building")}>Generate My Fitness Plan</button>
        <button className="as__skip" onClick={retake}>Retake assessment</button>
      </section>
    </main>
  );
}

// 16 Building your plan
export function BuildingPlan({ profile }) {
  const [error, setError] = useState("");
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let live = true;
    const started = Date.now();
    createPlan({ profile, days_per_week: profile?.days_per_week || 4, minutes_per_session: profile?.session_minutes || 45,
      equipment: EQUIP(profile), experience: profile?.experience || "beginner" })
      .then(() => new Promise((ok) => setTimeout(ok, Math.max(0, 1800 - (Date.now() - started)))))
      .then(() => {
        if (!live) return;
        try { sessionStorage.removeItem(DRAFT); localStorage.setItem(NOTIF_ASK, "1"); } catch { /* optional */ }
        navigate("/", { replace: true });
      })
      .catch((e) => live && setError(e.message || "Couldn't build your plan"));
    return () => { live = false; };
  }, [tries]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <main className="fg-screen as as--building" aria-busy={!error}>
      <header className="fg-header wk__header as__bhead">
        <button className="fg-back" onClick={() => goBack("/")} aria-label="Back">←</button>
        <img className="fg-logo" src={logo} alt="FITGPT" />
        <span />
      </header>
      <h1 className="as__bt">Building your plan…</h1>
      <p className="as__bs">{error ? "Something went wrong." : "This takes a few seconds"}</p>
      {error ? (
        <div className="as__berr">
          <p className="fg-error" role="alert">{error}</p>
          <button className="fg-btn fg-btn--primary" onClick={() => { setError(""); setTries((t) => t + 1); }}>Try again</button>
          <button className="as__skip" onClick={() => navigate("/", { replace: true })}>Go to home</button>
        </div>
      ) : (
        <div className="as__skel">{[90, 70, 140, 70, 70].map((h, i) => <i key={i} style={{ height: h, animationDelay: `${i * 0.12}s` }} />)}</div>
      )}
    </main>
  );
}

// 17 Notification permission (shown once over Home after the plan is built)
export function NotificationPrompt() {
  const [open, setOpen] = useState(() => { try { return localStorage.getItem(NOTIF_ASK) === "1"; } catch { return false; } });
  if (!open) return null;
  const close = (allowed) => {
    try {
      localStorage.removeItem(NOTIF_ASK);
      localStorage.setItem("fitgpt-reminders", JSON.stringify({ workouts: allowed, water: allowed, weekly: allowed }));
    } catch { /* optional */ }
    setOpen(false);
  };
  const allow = async () => {
    let ok = false;
    try { ok = "Notification" in window && (await Notification.requestPermission()) === "granted"; } catch { /* unsupported */ }
    close(ok);
  };
  const items = [["Workout reminders", "Before each planned session"], ["Water alerts", "Every 2 hours"], ["Weekly progress", "Sunday summary"]];
  return (
    <div className="as__overlay" role="dialog" aria-modal="true" aria-labelledby="as-np-title">
      <div className="as__modal">
        <span className="as__bell" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ff7800" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
        </span>
        <h2 id="as-np-title">Stay on track</h2>
        <p>Allow FITGPT to send reminders so you never miss a workout, a meal or your water goal.</p>
        <ul className="as__list">
          {items.map(([t, s]) => (
            <li key={t}><i aria-hidden="true">✓</i><span><strong>{t}</strong><small>{s}</small></span></li>
          ))}
        </ul>
        <button className="fg-btn fg-btn--primary" onClick={allow}>Allow notifications</button>
        <button className="as__notnow" onClick={() => close(false)}>Not now</button>
        <p className="as__fine">You can change this anytime in Settings.</p>
      </div>
    </div>
  );
}
