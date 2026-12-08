import { useRef, useState } from "react";
import { goBack, navigate } from "../ui/router.js";
import { Header } from "../workouts/Workouts.jsx";
import { searchLibrary } from "../workouts/library.js";
import { HOW_IT_WORKS, LEARN, MUSCLES, ORDER, BACK_VIEW, anatomy } from "./data.js";
import "../workouts/workouts.css";
import "./musclelab.css";

function InfoSheet({ title, items, onClose }) {
  return (
    <div className="sheet__scrim" onClick={onClose}>
      <div className="sheet ml__sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <i className="sheet__grab" /><h2>{title}</h2>
        <ol className="ml__info">{items.map(([h, p]) => <li key={h}><strong>{h}</strong><span>{p}</span></li>)}</ol>
        <button className="fg-btn fg-btn--glass" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

// ---------- 43 Muscle Lab ----------
export function MuscleLabScreen() {
  const [view, setView] = useState("front");
  const [chip, setChip] = useState("chest");
  const [sheet, setSheet] = useState(null);
  const rail = useRef(null);
  const groups = view === "front" ? ORDER.filter((k) => MUSCLES[k].view !== "back") : BACK_VIEW;
  const pick = (k) => { setChip(k); rail.current?.querySelector(`[data-k="${k}"]`)?.scrollIntoView({ behavior: "smooth", inline: "start", block: "nearest" }); };
  const menu = [
    ["💪", "Muscles", "Explore key muscles and their details", () => document.getElementById("ml-groups")?.scrollIntoView({ behavior: "smooth" })],
    ["🏋️", "Exercise", "Choose exercises for each muscle", () => navigate("/plan/library")],
    ["▶", "How It Works", "Learn muscle function, movement and action", () => setSheet("how")],
    ["📖", "Learn", "Anatomy guides and training tips", () => setSheet("learn")],
  ];
  return (
    <main className="fg-screen wk ml">
      <Header onBack={() => goBack("/coach")} />
      <p className="wk__eyebrow">MUSCLE INTELLIGENCE</p>
      <h1 className="fg-h1">Muscle Lab</h1>
      <p className="wk__sub">Explore your muscles. Understand every movement.</p>
      <section className="ml__hero">
        <div className="ml__body">
          <div className="wk__tabs ml__toggle" role="tablist" aria-label="Body view">
            {[["front", "Front"], ["back", "Back"]].map(([k, v]) => <button key={k} role="tab" aria-selected={view === k} className={view === k ? "on" : ""} onClick={() => { setView(k); setChip(k === "front" ? "chest" : "back"); }}>{v}</button>)}
          </div>
          {view === "front"
            ? <img src={anatomy} alt="Front view of the major muscles" />
            : <button className="ml__backview" onClick={() => navigate("/muscle-lab/back")}><img src={MUSCLES.back.hero} alt="Back muscles: trapezius, rhomboids and lats" /><span>Tap to explore the back</span></button>}
        </div>
        <div className="ml__menu">
          {menu.map(([icon, t, s, fn], i) => (
            <button key={t} className={`ml__menuitem${i === 0 ? " on" : ""}`} onClick={fn}>
              <span aria-hidden="true">{icon}</span><span><strong>{t}</strong><small>{s}</small></span><i>›</i>
            </button>
          ))}
        </div>
      </section>
      <h2 id="ml-groups" className="ml__h2">Explore Muscle Groups</h2>
      <div className="wk__chips ml__chips">
        {groups.map((k) => <button key={k} className={chip === k ? "on" : ""} onClick={() => pick(k)}>{MUSCLES[k].title}</button>)}
      </div>
      <div className="ml__rail" ref={rail}>
        {groups.map((k) => (
          <button key={k} data-k={k} className={`ml__card${chip === k ? " on" : ""}`} onClick={() => navigate(`/muscle-lab/${k}`)}>
            <img src={MUSCLES[k].card} alt="" />
            <span><strong>{MUSCLES[k].title}</strong><small>{MUSCLES[k].cardSub}</small></span><i>›</i>
          </button>
        ))}
      </div>
      {sheet === "how" && <InfoSheet title="How muscles work" items={HOW_IT_WORKS} onClose={() => setSheet(null)} />}
      {sheet === "learn" && <InfoSheet title="Training basics" items={LEARN} onClose={() => setSheet(null)} />}
    </main>
  );
}

// ---------- 44–49 Muscle details ----------
const TABS = [["overview", "Overview"], ["exercises", "Exercises"], ["workout", "Workout"], ["tips", "Tips"]];

export function MuscleScreen({ muscle }) {
  const m = MUSCLES[muscle];
  const [tab, setTab] = useState("overview");
  const [ex, setEx] = useState(null);
  if (!m) return <main className="fg-screen wk"><Header onBack={() => navigate("/muscle-lab")} /><p className="fg-sub">That muscle group isn't in Muscle Lab.</p></main>;
  const library = searchLibrary("", m.lib);
  const minutes = Math.round(m.workout.reduce((s, [, sets, , rest]) => s + sets * (40 + rest), 0) / 60) + 5;
  const start = () => navigate(`/muscle-lab/${muscle}/go`);
  return (
    <main className="fg-screen wk ml">
      <Header onBack={() => goBack("/muscle-lab")} />
      <p className="wk__eyebrow">MUSCLE LAB</p>
      <h1 className="fg-h1 ml__caps">{m.heading || m.title}</h1>
      <p className="wk__sub">{m.sub}</p>
      <img className="ml__detailhero" src={m.hero} alt={`${m.title} anatomy`} />
      <div className="wk__chips ml__tabs" role="tablist">
        {TABS.map(([k, v]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{v}</button>)}
      </div>

      {tab === "overview" && (<>
        <section className="ml__overview">
          <div><span className="ml__ico" aria-hidden="true">💪</span><span><strong>Muscle Overview</strong><small>{m.overview}</small></span></div>
          <div><strong>Primary Function</strong><ul>{m.functions.map((f) => <li key={f}>{f}</li>)}</ul></div>
        </section>
        <h2 className="ml__h2">{muscle === "core" ? "Core Exercises" : "Key Exercises"}</h2>
        <div className="ml__exrail">
          {m.exercises.map((e) => (
            <button key={e.name} className="ml__ex" onClick={() => setEx(e)} aria-label={`${e.name}, ${e.tag}`}>
              <img src={e.img} alt="" />
              {!e.baked && <span><strong>{e.name}</strong><small>{e.tag}</small></span>}
            </button>
          ))}
        </div>
        <section className="ml__train">
          <span className="ml__ico" aria-hidden="true">🏋️</span>
          <span><strong>Recommended Training</strong><small>{m.training}</small></span>
          <button className="fg-btn fg-btn--primary" onClick={start}>▶ Start Workout</button>
        </section>
      </>)}

      {tab === "exercises" && (
        <div className="wk__liblist">
          {library.map((e) => (
            <button key={e.name} className="wk__row" onClick={() => setEx({ name: e.name, tag: `${e.equip} · ${e.level}` })}>
              <span><strong>{e.name}</strong><small>{e.equip} · {e.level}</small></span><i>›</i>
            </button>
          ))}
        </div>
      )}

      {tab === "workout" && (<>
        <p className="wk__note">{m.workout.length} exercises · about {minutes} min · rest as shown</p>
        <div className="wk__card">
          {m.workout.map(([name, sets, reps, rest], i) => (
            <div key={name} className="ml__wrow"><b>{i + 1}</b><span><strong>{name}</strong><small>{sets} sets × {reps} · rest {rest} s</small></span></div>
          ))}
        </div>
        <button className="fg-btn fg-btn--primary pg__cta ml__cta" onClick={start}>▶ Start Workout</button>
      </>)}

      {tab === "tips" && (
        <ol className="ml__info ml__tips">{m.tips.map((t) => <li key={t}><span>{t}</span></li>)}</ol>
      )}

      {ex && (
        <div className="sheet__scrim" onClick={() => setEx(null)}>
          <div className="sheet ml__sheet" role="dialog" aria-modal="true" aria-label={ex.name} onClick={(e) => e.stopPropagation()}>
            <i className="sheet__grab" />
            {ex.img && <img className="ml__sheetimg" src={ex.img} alt="" />}
            <h2>{ex.name}</h2><p>{ex.tag}</p>
            {ex.how && <p className="ml__how">{ex.how}</p>}
            <button className="fg-btn fg-btn--primary" onClick={() => navigate("/plan/library")}>Add to my plan</button>
            <button className="fg-btn fg-btn--glass" onClick={() => setEx(null)}>Close</button>
          </div>
        </div>
      )}
    </main>
  );
}
