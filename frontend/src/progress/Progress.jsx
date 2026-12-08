import { useEffect, useMemo, useRef, useState } from "react";
import { deleteMeasurement, deleteWeight, getMeasurements, getNutritionDay, getNutritionDays, getProgress, getWorkouts, logWeight, saveMeasurement } from "../api.js";
import { goBack, navigate } from "../ui/router.js";
import { Header } from "../workouts/Workouts.jsx";
import { addPhoto, listPhotos, removePhoto, shrink } from "./photos.js";
import { RANGES, achievements, duration, fitScore, isoDay, measurementDeltas, monthlyBest, overview, parseDay, round1, signed, strengthRecords, weightTrend, workoutStreak } from "./stats.js";
import "../workouts/workouts.css";
import "../nutrition/nutrition.css";
import "./progress.css";

const fmtDay = (s, opts = { day: "numeric", month: "short" }) => parseDay(String(s)).toLocaleDateString("en-GB", opts);
const kg1 = (n) => `${Number(n).toFixed(1)} kg`;

// Shared loaders
export function useList(fn) {
  const [state, setState] = useState({ data: null, error: "" });
  const load = () => fn().then((data) => setState({ data, error: "" })).catch((e) => setState({ data: [], error: e.message }));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return [state, load];
}

/** Everything the score and achievements need, loaded once. */
export function useActivity() {
  const [s, set] = useState(null);
  useEffect(() => {
    const today = isoDay(new Date());
    Promise.all([
      getWorkouts().catch(() => []), getProgress().catch(() => []), getNutritionDays(today, 30).catch(() => []),
      getNutritionDay(today).then((d) => d.targets.protein_g).catch(() => 0),
    ]).then(([workouts, weights, mealDays, proteinTarget]) => set({ workouts, weights, mealDays, proteinTarget }));
  }, []);
  return s;
}

function Bars({ bars, unit = "", label }) {
  const max = Math.max(1, ...bars.map((b) => b.value || 0));
  return (
    <figure className="pg__chart" aria-label={label}>
      <figcaption>{label}</figcaption>
      <div className="pg__bars">
        {bars.map((b, i) => (
          <span key={i} className={b.current ? "on" : ""} title={b.value ? `${b.value}${unit}` : "No data"}>
            <i style={{ height: `${b.value ? Math.max(6, (b.value / max) * 100) : 0}%` }}>{b.value ? <em>{b.value}</em> : null}</i>
            <small>{b.label}</small>
          </span>
        ))}
      </div>
    </figure>
  );
}

const Row = ({ title, sub, to, onClick, right }) => (
  <button className="wk__row pg__row" onClick={onClick || (() => navigate(to))}>
    <span><strong>{title}</strong><small>{sub}</small></span>{right ? <b className="pg__val">{right}</b> : <i>›</i>}
  </button>
);

// ---------- 50 Progress overview ----------
export function ProgressScreen({ profile }) {
  const [range, setRange] = useState("week");
  const [{ data: workouts }] = useList(getWorkouts);
  const [{ data: weights }] = useList(getProgress);
  const [{ data: measures }] = useList(getMeasurements);
  if (!workouts || !weights) return <main className="fg-screen wk"><Header onBack={() => goBack("/")} /><p className="fg-sub">Loading…</p></main>;
  const o = overview(workouts, { range, weightKg: profile?.weight_kg, daysPerWeek: profile?.days_per_week || 3 });
  const t = weightTrend(weights);
  const records = strengthRecords(workouts);
  const m = measurementDeltas(measures || []);
  const bf = m.current?.body_fat_pct;
  const sub = { week: "This week", month: "Last 5 weeks", quarter: "Last 3 months" }[range];
  return (
    <main className="fg-screen wk pg">
      <Header onBack={() => goBack("/")} />
      <h1 className="fg-h1">Progress</h1>
      <p className="wk__sub">{sub}</p>
      <div className="wk__chips" role="tablist" aria-label="Range">
        {Object.entries(RANGES).map(([k, v]) => <button key={k} role="tab" aria-selected={range === k} className={range === k ? "on" : ""} onClick={() => setRange(k)}>{v}</button>)}
      </div>
      <div className="pg__tiles">
        <span><b>{o.workouts}</b><small>Workouts</small></span>
        <span><b>{duration(o.seconds)}</b><small>Training</small></span>
        <span><b>{o.goalPct}%</b><small>Plan goal</small></span>
      </div>
      <Bars label="Calories burned (kcal)" bars={o.bars.map((b) => ({ label: b.label, value: b.kcal, current: b.current }))} />
      {!o.workouts && <p className="wk__note pg__hint">Finish a workout and your calories show up here.</p>}
      <div className="pg__list">
        <Row title="Weight trend" to="/progress/weight"
          sub={t.latest ? (t.monthChange != null ? `${t.monthChange <= 0 ? "Down" : "Up"} ${Math.abs(t.monthChange).toFixed(1)} kg this month` : `Latest ${kg1(t.latest.weight_kg)}`) : "Log your first weigh-in"} />
        <Row title="Strength records" to="/progress/strength" sub={records.length ? `${records.length} lift${records.length > 1 ? "s" : ""} tracked · best ${records[0].exercise} ${records[0].weight_kg} kg` : "Log weights in a workout to see your bests"} />
        <Row title="Body measurements" to="/progress/body" sub={m.latest ? `Last updated ${fmtDay(m.latest.day)}${bf ? ` · body fat ${bf}%` : ""}` : "Chest, waist, arms and more"} />
        <Row title="Progress photos" to="/progress/photos" sub="Private, saved only on this phone" />
        <Row title="Workout history" to="/plan/history" sub={workouts.length ? `${workouts.length} session${workouts.length > 1 ? "s" : ""} logged` : "See past sessions"} />
        <Row title="Achievements" to="/profile/achievements" sub="Badges and your FitGPT score" />
      </div>
    </main>
  );
}

// ---------- 51 Weight trend + 90 Log weight ----------
export function WeightScreen({ profile, onLatestWeight }) {
  const [{ data, error }, reload] = useList(getProgress);
  const [open, setOpen] = useState(false);
  if (!data) return <main className="fg-screen wk"><Header onBack={() => goBack("/progress")} /><p className="fg-sub">Loading…</p></main>;
  const t = weightTrend(data);
  const target = profile?.target_weight_kg;
  const remove = async (id) => { await deleteWeight(id).catch(() => {}); reload(); };
  return (
    <main className="fg-screen wk pg">
      <Header onBack={() => goBack("/progress")} />
      <h1 className="fg-h1">Weight trend</h1>
      <p className="wk__sub">Last 5 weeks</p>
      {error && <p className="fg-error">{error}</p>}
      <div className="pg__tiles">
        <span><b>{t.latest ? kg1(t.latest.weight_kg) : "–"}</b><small>Current</small></span>
        <span><b>{t.monthChange != null ? signed(t.monthChange, " kg") : "–"}</b><small>This month</small></span>
        <button onClick={() => navigate("/profile/goal")}><b>{target ? `${target} kg` : "Set"}</b><small>Target</small></button>
      </div>
      <Bars label="Weekly average (kg)" unit=" kg" bars={t.weeks.map((w) => ({ label: w.label, value: w.avg ? round1(w.avg) : null, current: w.current }))} />
      {target && t.latest && <p className="wk__note pg__hint">{Math.abs(t.latest.weight_kg - target) < 0.3 ? "You're at your target weight. 🎯" : `${Math.abs(round1(t.latest.weight_kg - target))} kg to your target of ${target} kg.`}</p>}
      <h2 className="wk__label">WEIGH-INS</h2>
      <div className="pg__list">
        {t.recent.slice(0, 8).map((w, i) => (
          <div key={w.id} className="wk__row wk__row--static pg__row">
            <span><strong>{i === 0 && w.day === isoDay(new Date()) ? "Today" : fmtDay(w.day, { weekday: "short", day: "numeric", month: "short" })}</strong><small>Weigh-in</small></span>
            <b className="pg__val">{kg1(w.weight_kg)}</b>
            <button className="wk__x" onClick={() => remove(w.id)} aria-label={`Delete ${fmtDay(w.day)} weigh-in`}>✕</button>
          </div>
        ))}
        {!t.recent.length && <p className="wk__empty-line">No weigh-ins yet. Weigh yourself in the morning for the clearest trend.</p>}
      </div>
      <button className="fg-btn fg-btn--primary pg__cta" onClick={() => setOpen(true)}>Log weight</button>
      {open && <LogWeightSheet trend={t} fallback={profile?.weight_kg} onClose={() => setOpen(false)}
        onSaved={(w) => { setOpen(false); reload(); const latest = !t.latest || w.day >= t.latest.day; if (latest) onLatestWeight?.(w.weight_kg); }} />}
    </main>
  );
}

function LogWeightSheet({ trend, fallback, onClose, onSaved }) {
  const today = isoDay(new Date()); const yest = isoDay(new Date(Date.now() - 86400000));
  const [when, setWhen] = useState("today");
  const [day, setDay] = useState(today);
  const [text, setText] = useState(() => round1(trend.latest?.weight_kg || fallback || 70).toFixed(1));
  const val = Number(text.replace(",", "."));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const pick = (w) => { setWhen(w); if (w === "today") setDay(today); if (w === "yesterday") setDay(yest); };
  const step = (d) => setText((t) => Math.min(300, Math.max(30, round1((Number(t.replace(",", ".")) || 70) + d))).toFixed(1));
  const weekAgo = trend.recent.find((w) => parseDay(w.day) <= parseDay(day) - 6 * 86400000);
  const diff = weekAgo ? round1(val - weekAgo.weight_kg) : null;
  async function save() {
    setBusy(true); setErr("");
    try { onSaved(await logWeight(day, round1(val))); } catch (e) { setErr(e.message); setBusy(false); }
  }
  return (
    <div className="sheet__scrim" onClick={onClose}>
      <div className="sheet pg__sheet" role="dialog" aria-modal="true" aria-label="Log weight" onClick={(e) => e.stopPropagation()}>
        <i className="sheet__grab" /><h2>Log weight</h2>
        <div className="wk__chips pg__center">
          {[["today", "Today"], ["yesterday", "Yesterday"], ["pick", "Pick date"]].map(([k, v]) => <button key={k} className={when === k ? "on" : ""} onClick={() => pick(k)}>{v}</button>)}
        </div>
        {when === "pick" && <label className="nu__field"><small>Date</small><input type="date" value={day} max={today} onChange={(e) => e.target.value && setDay(e.target.value)} /></label>}
        <div className="pg__stepper">
          <button onClick={() => step(-0.1)} aria-label="Decrease by 0.1 kg">−</button>
          <label><input inputMode="decimal" aria-label="Weight in kg" value={text} onChange={(e) => /^\d{0,3}([.,]\d?)?$/.test(e.target.value) && setText(e.target.value)} /></label>
          <button onClick={() => step(0.1)} aria-label="Increase by 0.1 kg">+</button>
        </div>
        <p className={`pg__since${diff != null && diff < 0 ? " down" : ""}`}>kg{diff != null ? ` · ${signed(diff)} since last week` : ""}</p>
        <p>Weigh yourself at the same time each morning for the clearest trend.</p>
        {err && <p className="fg-error">{err}</p>}
        <button className="fg-btn fg-btn--primary" disabled={busy || !(val >= 30 && val <= 300)} onClick={save}>{busy ? "Saving…" : "Save weight"}</button>
      </div>
    </div>
  );
}

// ---------- 53 Strength records ----------
export function StrengthScreen() {
  const [{ data: workouts }] = useList(getWorkouts);
  const [pick, setPick] = useState(null);
  const records = useMemo(() => strengthRecords(workouts || []), [workouts]);
  if (!workouts) return <main className="fg-screen wk"><Header onBack={() => goBack("/progress")} /><p className="fg-sub">Loading…</p></main>;
  const chosen = pick || records[0]?.exercise;
  return (
    <main className="fg-screen wk pg">
      <Header onBack={() => goBack("/progress")} />
      <h1 className="fg-h1">Strength records</h1>
      <p className="wk__sub">Your personal bests{records.length ? " · tap a lift to see its chart" : ""}</p>
      <div className="pg__list">
        {records.map((r) => (
          <Row key={r.exercise} title={r.exercise} sub={`${r.reps} rep${r.reps === 1 ? "" : "s"} · ${fmtDay(r.at.slice(0, 10))}`} right={`${r.weight_kg} kg`}
            onClick={() => setPick(r.exercise)} />
        ))}
      </div>
      {!records.length && (
        <div className="wk__card pg__empty"><p className="wk__empty-line">No records yet. Enter the weight you lift for each set during a workout and your bests appear here.</p>
          <button className="fg-btn fg-btn--outline" onClick={() => navigate("/plan")}>Go to my plan</button></div>
      )}
      {chosen && <Bars label={`${chosen} (kg)`} unit=" kg" bars={monthlyBest(workouts, chosen)} />}
    </main>
  );
}

// ---------- 52 / 91 Body measurements ----------
const FIELDS = [["chest_cm", "Chest"], ["waist_cm", "Waist"], ["hips_cm", "Hips"], ["neck_cm", "Neck"], ["arm_cm", "Arm"], ["thigh_cm", "Thigh"]];
// For these, getting smaller is the usual goal, so a drop is shown in green
const SHRINK = new Set(["waist_cm", "hips_cm", "body_fat_pct"]);

function Delta({ k, v }) {
  if (v == null || v === 0) return null;
  const good = SHRINK.has(k) ? v < 0 : v > 0;
  return <em className={`pg__delta ${good ? "good" : "bad"}`}>{signed(v, k === "body_fat_pct" ? "%" : " cm")}</em>;
}

export function BodyTabs({ on }) {
  return (
    <div className="wk__tabs pg__tabs" role="tablist">
      <button role="tab" aria-selected={on === "body"} className={on === "body" ? "on" : ""} onClick={() => navigate("/progress/body", { replace: true })}>Measurements</button>
      <button role="tab" aria-selected={on === "photos"} className={on === "photos" ? "on" : ""} onClick={() => navigate("/progress/photos", { replace: true })}>Progress photos</button>
    </div>
  );
}

export function MeasurementsScreen({ profile }) {
  const [{ data, error }, reload] = useList(getMeasurements);
  const [edit, setEdit] = useState(null); // null | {} (new) | row
  if (!data) return <main className="fg-screen wk"><Header onBack={() => goBack("/progress")} /><p className="fg-sub">Loading…</p></main>;
  const { latest, current, previous, delta, history } = measurementDeltas(data);
  const needsHips = profile?.sex === "female";
  return (
    <main className="fg-screen wk pg">
      <Header onBack={() => goBack("/progress")} />
      <h1 className="fg-h1">Body measurements</h1>
      <p className="wk__sub">{latest ? `Last updated ${fmtDay(latest.day)} · measure every 2 weeks` : "Track changes beyond the scale"}</p>
      <BodyTabs on="body" />
      {error && <p className="fg-error">{error}</p>}
      {latest ? (<>
        <section className="pg__bf">
          <small>ESTIMATED BODY FAT</small>
          {current.body_fat_pct != null
            ? <div><b>{current.body_fat_pct}%</b><Delta k="body_fat_pct" v={delta.body_fat_pct} /></div>
            : <div><b className="pg__bfmiss">–</b></div>}
          <p>{current.body_fat_pct != null ? "US Navy method · from waist, neck and height" : `Add waist and neck${needsHips ? " and hips" : ""} to estimate body fat`}</p>
        </section>
        {previous && <p className="pg__vs">Compared with {fmtDay(previous.day)}</p>}
        <div className="pg__grid">
          {FIELDS.map(([k, label]) => (
            <div key={k} className="pg__cell"><small>{label}</small>
              <span><b>{current[k] != null ? `${current[k]} cm` : "–"}</b><Delta k={k} v={delta[k]} /></span></div>
          ))}
        </div>
        <h2 className="wk__label">HISTORY</h2>
        <div className="wk__card">
          {history.map((r) => (
            <button key={r.id} className="pg__hist" onClick={() => setEdit(r)}>
              <span><strong>{fmtDay(r.day, { day: "numeric", month: "short", year: "numeric" })}</strong>
                <small>{[r.waist_cm && `Waist ${r.waist_cm}`, r.body_fat_pct && `Body fat ${r.body_fat_pct}%`].filter(Boolean).join(" · ") || "Measurements saved"}</small></span><i>›</i>
            </button>
          ))}
        </div>
      </>) : (
        <div className="wk__card pg__empty"><p className="wk__empty-line">Measure with a soft tape in the morning. Waist and neck{needsHips ? " and hips" : ""} also give you a body fat estimate.</p></div>
      )}
      <button className="fg-btn fg-btn--primary pg__cta" onClick={() => setEdit({})}>Add measurements</button>
      {edit && <MeasureSheet row={edit} last={current} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload(); }} />}
    </main>
  );
}

function MeasureSheet({ row, last, onClose, onSaved }) {
  const isNew = !row.id;
  const [day, setDay] = useState(row.day ? String(row.day) : isoDay(new Date()));
  const [vals, setVals] = useState(() => Object.fromEntries(FIELDS.map(([k]) => [k, row[k] != null ? String(row[k]) : ""])));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const any = FIELDS.some(([k]) => vals[k] !== "");
  async function save(e) {
    e.preventDefault(); setBusy(true); setErr("");
    const body = { day, ...Object.fromEntries(FIELDS.map(([k]) => [k, vals[k] === "" ? null : Number(vals[k].replace(",", "."))])) };
    try { await saveMeasurement(body); onSaved(); } catch (x) { setErr(x.message); setBusy(false); }
  }
  async function remove() { setBusy(true); await deleteMeasurement(row.id).catch(() => {}); onSaved(); }
  return (
    <div className="sheet__scrim" onClick={onClose}>
      <form className="sheet pg__sheet" onSubmit={save} onClick={(e) => e.stopPropagation()} aria-label="Measurements">
        <i className="sheet__grab" /><h2>{isNew ? "Add measurements" : "Edit measurements"}</h2>
        <p>Fill in what you measured. Saving the same day again updates it.</p>
        <label className="nu__field"><small>Date</small><input type="date" value={day} max={isoDay(new Date())} onChange={(e) => e.target.value && setDay(e.target.value)} disabled={!isNew} /></label>
        <div className="pg__form">
          {FIELDS.map(([k, label]) => (
            <label key={k} className="nu__field"><small>{label} (cm)</small>
              <input inputMode="decimal" value={vals[k]} placeholder={last?.[k] != null ? String(last[k]) : ""} onChange={(e) => setVals({ ...vals, [k]: e.target.value })} /></label>
          ))}
        </div>
        {err && <p className="fg-error">{err}</p>}
        <button className="fg-btn fg-btn--primary" type="submit" disabled={busy || !any}>{busy ? "Saving…" : "Save"}</button>
        {!isNew && <button className="sheet__del" type="button" onClick={remove} disabled={busy}>Delete this entry</button>}
      </form>
    </div>
  );
}

// ---------- 92 Progress photos (device only) ----------
const POSES = [["front", "Front"], ["side", "Side"], ["back", "Back"]];

export function PhotosScreen() {
  const [photos, setPhotos] = useState(null);
  const [err, setErr] = useState("");
  const [pose, setPose] = useState("front");
  const [view, setView] = useState(null);
  const [{ data: weights }] = useList(getProgress);
  const input = useRef(null);
  const urls = useRef(new Map());
  const load = () => listPhotos().then(setPhotos).catch((e) => { setErr(e.message); setPhotos([]); });
  useEffect(() => { load(); return () => urls.current.forEach((u) => URL.revokeObjectURL(u)); }, []);
  const src = (p) => { if (!urls.current.has(p.id)) urls.current.set(p.id, URL.createObjectURL(p.blob)); return urls.current.get(p.id); };
  const weightOn = (day) => { const w = [...(weights || [])].reverse().find((x) => x.day <= day); return w && Math.abs(parseDay(day) - parseDay(w.day)) < 8 * 86400000 ? w.weight_kg : null; };

  async function onFile(e) {
    const f = e.target.files?.[0]; e.target.value = "";
    if (!f) return;
    try { setErr(""); await addPhoto({ pose, day: isoDay(new Date()), blob: await shrink(f) }); load(); } catch (x) { setErr(x.message || "Couldn't save that photo"); }
  }

  if (!photos) return <main className="fg-screen wk"><Header onBack={() => goBack("/progress")} /><p className="fg-sub">Loading…</p></main>;
  const mine = photos.filter((p) => p.pose === pose);
  const first = mine[0]; const last = mine[mine.length - 1];
  const months = first && last ? Math.round((parseDay(last.day) - parseDay(first.day)) / (30 * 86400000)) : 0;
  const wFirst = first && weightOn(first.day); const wLast = last && weightOn(last.day);
  const cap = (p) => `${fmtDay(p.day)}${weightOn(p.day) ? ` · ${weightOn(p.day).toFixed(1)} kg` : ""}`;
  return (
    <main className="fg-screen wk pg">
      <Header onBack={() => goBack("/progress")} />
      <h1 className="fg-h1">Progress photos</h1>
      <p className="wk__sub">Saved only on this phone · private</p>
      <BodyTabs on="photos" />
      <div className="wk__chips">{POSES.map(([k, v]) => <button key={k} className={pose === k ? "on" : ""} onClick={() => setPose(k)}>{v}</button>)}</div>
      {err && <p className="fg-error">{err}</p>}
      {mine.length >= 2 ? (
        <section className="pg__compare">
          <div>{[first, last].map((p) => <figure key={p.id}><img src={src(p)} alt={`${pose} photo, ${fmtDay(p.day)}`} /><figcaption>{cap(p)}</figcaption></figure>)}</div>
          <p><b>{months >= 1 ? `${months} month${months > 1 ? "s" : ""} apart` : "Under a month apart"}{wFirst && wLast && round1(wLast - wFirst) !== 0 ? ` · ${signed(round1(wLast - wFirst), " kg")}` : ""}</b></p>
        </section>
      ) : (
        <div className="wk__card pg__empty"><p className="wk__empty-line">{mine.length ? "Add one more photo of this pose later to see a side-by-side comparison." : "Take a photo in the same spot and light every 2–4 weeks. Photos never leave this phone."}</p></div>
      )}
      {photos.length > 0 && <h2 className="wk__label">ALL PHOTOS</h2>}
      <div className="pg__strip">
        {[...photos].reverse().map((p) => <button key={p.id} onClick={() => setView(p)} aria-label={`Open ${p.pose} photo from ${fmtDay(p.day)}`}><img src={src(p)} alt="" /></button>)}
      </div>
      <input ref={input} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
      <button className="fg-btn fg-btn--primary pg__cta" onClick={() => input.current?.click()}>Add {POSES.find(([k]) => k === pose)[1].toLowerCase()} photo</button>
      {view && (
        <div className="sheet__scrim" onClick={() => setView(null)}>
          <div className="sheet pg__sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Photo">
            <img className="pg__big" src={src(view)} alt={`${view.pose} photo, ${fmtDay(view.day)}`} />
            <p>{POSES.find(([k]) => k === view.pose)?.[1]} · {cap(view)}</p>
            <button className="fg-btn fg-btn--glass" onClick={() => setView(null)}>Close</button>
            <button className="sheet__del" onClick={async () => { await removePhoto(view.id).catch(() => {}); URL.revokeObjectURL(urls.current.get(view.id)); urls.current.delete(view.id); setView(null); load(); }}>Delete photo</button>
          </div>
        </div>
      )}
    </main>
  );
}

// ---------- 93 Achievements ----------
export function AchievementsScreen({ profile }) {
  const a = useActivity();
  const [photos, setPhotos] = useState(0);
  useEffect(() => { listPhotos().then((p) => setPhotos(p.length)).catch(() => {}); }, []);
  if (!a) return <main className="fg-screen wk"><Header onBack={() => goBack("/profile")} /><p className="fg-sub">Loading…</p></main>;
  const list = achievements({ ...a, profile, photos });
  const done = list.filter((x) => x.done).sort((x, y) => (y.at || "").localeCompare(x.at || ""));
  const next = list.filter((x) => !x.done).sort((x, y) => y.have / y.target - x.have / x.target);
  const score = fitScore({ ...a, daysPerWeek: profile?.days_per_week || 3 });
  const streak = workoutStreak(a.workouts);
  return (
    <main className="fg-screen wk pg">
      <Header onBack={() => goBack("/profile")} />
      <h1 className="fg-h1">Achievements</h1>
      <p className="wk__sub">{done.length} of {list.length} unlocked{streak > 1 ? ` · ${streak}-day streak 🔥` : ""}</p>
      <section className="pg__score">
        <span className="wk__ring pg__ring" style={{ "--p": score }}><b>{score}</b></span>
        <span><strong>FitGPT score</strong><small>Last 7 days: workouts vs your plan, days with meals logged, and weigh-ins</small></span>
      </section>
      {done.length > 0 && (<><h2 className="wk__label">UNLOCKED</h2>
        <div className="pg__badges">{done.map((x) => <Badge key={x.id} a={x} />)}</div></>)}
      {next.length > 0 && (<><h2 className="wk__label">NEXT UP</h2>
        <div className="pg__badges">{next.map((x) => <Badge key={x.id} a={x} />)}</div></>)}
    </main>
  );
}

function Badge({ a }) {
  return (
    <div className={`pg__badge${a.done ? " on" : ""}`}>
      <span aria-hidden="true">{a.icon}</span><strong>{a.title}</strong>
      <small>{a.done ? (a.at ? `Earned ${fmtDay(a.at)}` : "Earned") : `${Number.isInteger(a.have) ? a.have : a.have.toFixed(1)} of ${a.target} ${a.unit}`}</small>
      {!a.done && <i><em style={{ width: `${(a.have / a.target) * 100}%` }} /></i>}
    </div>
  );
}
