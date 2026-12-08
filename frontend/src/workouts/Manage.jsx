import { useEffect, useMemo, useRef, useState } from "react";
import { getWorkout, getWorkouts, updatePlan } from "../api.js";
import { goBack, navigate } from "../ui/router.js";
import { Header, usePlan } from "./Workouts.jsx";
import { dayImage, exerciseInfo, kcal } from "./data.js";
import { GROUPS, defaultsFor, searchLibrary } from "./library.js";
import { REST_CHOICES, STEP_CHOICES, loadSettings, saveSettings, scheduleOf, weekday } from "./settings.js";
import "./workouts.css";

const WD = ["M", "T", "W", "T", "F", "S", "S"];
const WD_LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const dayKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const FEEL = { easy: "Easy", right: "Just right", hard: "Hard" };
const kg = (n) => `${Math.round(n).toLocaleString("en-IN")} kg`;
const shortDate = (d) => d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

function useWorkouts() {
  const [list, setList] = useState(null);
  useEffect(() => { getWorkouts().then(setList).catch(() => setList([])); }, []);
  return list;
}

// ---------- 79 Plan calendar ----------
export function CalendarScreen() {
  const [{ loading, plan }] = usePlan();
  const workouts = useWorkouts();
  const now = new Date();
  const [month, setMonth] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [picked, setPicked] = useState(now);
  const days = plan?.plan?.days || [];
  const sched = scheduleOf(plan?.plan);
  const byDay = useMemo(() => {
    const m = new Map();
    (workouts || []).forEach((w) => { const k = dayKey(new Date(w.started_at)); m.set(k, [...(m.get(k) || []), w]); });
    return m;
  }, [workouts]);

  const first = new Date(month.y, month.m, 1);
  const lead = weekday(first);
  const count = new Date(month.y, month.m + 1, 0).getDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => new Date(month.y, month.m, i + 1))];
  while (cells.length % 7) cells.push(null);
  const today0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const planIndex = (d) => sched.indexOf(weekday(d));
  const shift = (n) => setMonth(({ y, m }) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; });

  const isToday = dayKey(picked) === dayKey(now);
  const pickedDone = byDay.get(dayKey(picked)) || [];
  const pi = planIndex(picked);
  const pickedDay = pi >= 0 ? days[pi] : null;

  return (
    <main className="fg-screen wk">
      <Header onBack={() => goBack("/plan")} />
      <h1 className="fg-h1">Plan calendar</h1>
      <p className="wk__sub">{plan ? `${days.length} training days a week` : "Create a plan to see your schedule"}</p>
      <section className="cal" aria-label="Training calendar">
        <div className="cal__head">
          <strong>{first.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</strong>
          <span><button onClick={() => shift(-1)} aria-label="Previous month">‹</button><button onClick={() => shift(1)} aria-label="Next month">›</button></span>
        </div>
        <div className="cal__grid">
          {WD.map((d, i) => <b key={i}>{d}</b>)}
          {cells.map((d, i) => {
            if (!d) return <span key={i} />;
            const done = byDay.has(dayKey(d));
            const planned = !loading && plan && planIndex(d) >= 0 && d >= today0;
            const cls = ["cal__day", done && "done", planned && "planned", dayKey(d) === dayKey(now) && "today", dayKey(d) === dayKey(picked) && "picked"].filter(Boolean).join(" ");
            return <button key={i} className={cls} onClick={() => setPicked(d)} aria-label={`${d.toDateString()}${done ? ", workout done" : planned ? ", workout planned" : ""}`}>{d.getDate()}<i /></button>;
          })}
        </div>
      </section>
      <div className="cal__legend"><span><i className="done" />Done</span><span><i className="planned" />Planned</span><span><i className="today" />Today</span></div>
      <h2 className="wk__label">{isToday ? "TODAY · " : ""}{shortDate(picked).toUpperCase()}</h2>
      {pickedDone.map((w) => (
        <button key={w.id} className="wk__row" onClick={() => navigate(`/plan/history/${w.id}`)}>
          <img src={dayImage(w.title)} alt="" /><span><strong>{w.title}</strong><small>Done · {Math.round(w.duration_s / 60)} min · {kg(w.volume_kg)}</small></span><i>›</i>
        </button>
      ))}
      {!pickedDone.length && pickedDay && (
        <button className="wk__row" onClick={() => navigate(`/plan/day/${pi}`)}>
          <img src={dayImage(pickedDay.focus, pi)} alt="" /><span><strong>Day {pi + 1} · {pickedDay.focus || pickedDay.day}</strong>
            <small>{plan.plan.minutes || 45} min · {pickedDay.exercises.length} exercises</small></span><i>›</i>
        </button>
      )}
      {!pickedDone.length && !pickedDay && <p className="wk__empty-line">{plan ? "Rest day. Recovery is part of the plan." : "No plan yet."}</p>}
      {isToday && pickedDay && !pickedDone.length && <button className="fg-btn fg-btn--primary wk__start" onClick={() => navigate(`/plan/day/${pi}/go`)}>Start today's workout</button>}
    </main>
  );
}

// ---------- 80 Edit plan ----------
const DRAFT = "fitgpt-plan-draft";
const readDraft = () => { try { return JSON.parse(sessionStorage.getItem(DRAFT)); } catch { return null; } };
const writeDraft = (d) => { try { sessionStorage.setItem(DRAFT, JSON.stringify(d)); } catch { /* optional */ } };
const clearDraft = () => { try { sessionStorage.removeItem(DRAFT); } catch { /* optional */ } };

function useDraft() {
  const [{ loading, plan }] = usePlan();
  const [draft, setDraft] = useState(null);
  const ref = useRef(null);
  useEffect(() => {
    if (!plan) return;
    const saved = readDraft();
    ref.current = saved?.id === plan.id ? saved : { id: plan.id, day: 0, dirty: false,
      plan: { ...structuredClone(plan.plan), schedule: scheduleOf(plan.plan), minutes: plan.plan.minutes || 45 } };
    setDraft(ref.current);
  }, [plan]);
  // Saved straight away (not in a state updater) so the change survives navigating to another screen.
  const change = (fn) => { const n = structuredClone(ref.current); fn(n); n.dirty = true; writeDraft(n); ref.current = n; setDraft(n); };
  return { loading, plan, draft, change };
}

export function EditPlanScreen() {
  const { loading, plan, draft, change } = useDraft();
  const [open, setOpen] = useState(-1);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [leave, setLeave] = useState(false);
  if (loading || (plan && !draft)) return <main className="fg-screen wk"><Header onBack={() => goBack("/plan")} /><p className="fg-sub">Loading…</p></main>;
  if (!plan) return <main className="fg-screen wk"><Header onBack={() => navigate("/plan")} /><p className="fg-sub">Create a plan first, then you can edit it here.</p></main>;

  const p = draft.plan;
  const day = p.days[draft.day];
  const need = p.days.length;
  const picked = p.schedule.length;
  const back = () => (draft.dirty ? setLeave(true) : (clearDraft(), navigate("/plan")));
  const toggleDay = (i) => change((d) => {
    const s = new Set(d.plan.schedule);
    if (s.has(i)) s.delete(i); else s.add(i);
    d.plan.schedule = [...s].sort((a, b) => a - b);
  });
  const move = (i, by) => { change((d) => { const ex = d.plan.days[d.day].exercises; const [x] = ex.splice(i, 1); ex.splice(i + by, 0, x); }); setOpen(i + by); };

  async function save() {
    if (picked !== need) { setErr(`Pick ${need} training day${need > 1 ? "s" : ""} to match your plan.`); return; }
    setBusy(true); setErr("");
    try { await updatePlan(draft.id, p); clearDraft(); navigate("/plan", { replace: true }); } catch (e) { setErr(e.message); setBusy(false); }
  }

  return (
    <main className="fg-screen wk">
      <Header onBack={back} />
      <h1 className="fg-h1">Edit plan</h1>
      <p className="wk__sub">Changes apply from your next session.</p>
      <h2 className="wk__label">TRAINING DAYS <em>{picked}/{need}</em></h2>
      <div className="wk__weekdays">
        {WD.map((d, i) => <button key={i} className={p.schedule.includes(i) ? "on" : ""} onClick={() => toggleDay(i)} aria-pressed={p.schedule.includes(i)} aria-label={WD_LONG[i]}>{d}</button>)}
      </div>
      {need > 1 && <div className="wk__chips">{p.days.map((d, i) => <button key={i} className={draft.day === i ? "on" : ""} onClick={() => { change((n) => { n.day = i; }); setOpen(-1); }}>Day {i + 1}</button>)}</div>}
      <h2 className="wk__label">DAY {draft.day + 1} · {(day.focus || day.day).toUpperCase()}{picked === need ? ` · ${WD_LONG[p.schedule[draft.day]].toUpperCase()}` : ""}</h2>
      <div className="wk__editlist">
        {day.exercises.map((ex, i) => (
          <div key={`${ex.name}-${i}`} className={`wk__editrow${open === i ? " open" : ""}`}>
            <div className="wk__editmain">
              <button className="wk__edittext" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
                <span aria-hidden="true">⋮⋮</span><span><strong>{ex.name}</strong><small>{ex.sets} sets × {ex.reps} reps</small></span>
              </button>
              <button className="wk__link" onClick={() => navigate(`/plan/library?swap=${i}`)}>Swap</button>
              <button className="wk__x" onClick={() => change((d) => { d.plan.days[d.day].exercises.splice(i, 1); })} disabled={day.exercises.length === 1} aria-label={`Remove ${ex.name}`}>✕</button>
            </div>
            {open === i && (
              <div className="wk__editmore">
                <span>Sets<span className="wk__step">
                  <button onClick={() => change((d) => { const e = d.plan.days[d.day].exercises[i]; e.sets = Math.max(1, e.sets - 1); })} aria-label="Fewer sets">−</button><b>{ex.sets}</b>
                  <button onClick={() => change((d) => { const e = d.plan.days[d.day].exercises[i]; e.sets = Math.min(10, e.sets + 1); })} aria-label="More sets">+</button></span></span>
                <span>Reps<input value={ex.reps} maxLength={20} onChange={(e) => { const v = e.target.value; change((d) => { d.plan.days[d.day].exercises[i].reps = v; }); }} aria-label="Reps" /></span>
                <span className="wk__moves">
                  <button onClick={() => move(i, -1)} disabled={i === 0}>↑ Move up</button>
                  <button onClick={() => move(i, 1)} disabled={i === day.exercises.length - 1}>↓ Move down</button>
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
      <button className="fg-btn fg-btn--outline wk__add" onClick={() => navigate("/plan/library")} disabled={day.exercises.length >= 15}>+ Add exercise</button>
      <h2 className="wk__label">SESSION LENGTH</h2>
      <div className="wk__chips">{[30, 45, 60, 75].map((m) => <button key={m} className={p.minutes === m ? "on" : ""} onClick={() => change((d) => { d.plan.minutes = m; })}>{m} min</button>)}</div>
      {err && <p className="fg-error">{err}</p>}
      <button className="fg-btn fg-btn--primary wk__start" onClick={save} disabled={busy || !draft.dirty}>{busy ? "Saving…" : "Save changes"}</button>
      <button className="wk__textbtn" onClick={() => { clearDraft(); navigate("/plan?rebuild=1"); }}>Rebuild the whole plan with AI</button>
      {leave && (
        <div className="sheet__scrim" onClick={() => setLeave(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <i className="sheet__grab" /><h2>Discard changes?</h2><p>Your edits to this plan haven't been saved.</p>
            <button className="fg-btn fg-btn--primary" onClick={() => { setLeave(false); save(); }}>Save changes</button>
            <button className="fg-btn fg-btn--danger" onClick={() => { clearDraft(); navigate("/plan"); }}>Discard</button>
            <button className="fg-btn fg-btn--glass" onClick={() => setLeave(false)}>Keep editing</button>
          </div>
        </div>
      )}
    </main>
  );
}

// ---------- 81 Exercise library ----------
export function LibraryScreen({ swap }) {
  const { loading, plan, draft, change } = useDraft();
  const [text, setText] = useState("");
  const [group, setGroup] = useState("All");
  const list = useMemo(() => searchLibrary(text, group), [text, group]);
  if (loading || (plan && !draft)) return <main className="fg-screen wk"><Header onBack={() => goBack("/plan/edit")} /><p className="fg-sub">Loading…</p></main>;
  if (!plan) return <main className="fg-screen wk"><Header onBack={() => navigate("/plan")} /><p className="fg-sub">Create a plan first.</p></main>;

  const day = draft.plan.days[draft.day];
  const target = swap != null ? day.exercises[swap] : null;
  const inDay = new Set(day.exercises.map((e) => e.name.toLowerCase()));
  function use(e) {
    change((d) => {
      const ex = d.plan.days[d.day].exercises;
      if (target) ex[swap] = { ...ex[swap], name: e.name };
      else ex.push({ name: e.name, ...defaultsFor(e) });
    });
    navigate("/plan/edit", { replace: true });
  }
  return (
    <main className="fg-screen wk">
      <Header onBack={() => navigate("/plan/edit", { replace: true })} />
      <h1 className="fg-h1">Exercise library</h1>
      <p className="wk__sub">{target ? `Replacing ${target.name} · Day ${draft.day + 1}` : `Adding to Day ${draft.day + 1}`}</p>
      <label className="wk__search"><span aria-hidden="true">⌕</span><input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search exercises" aria-label="Search exercises" /></label>
      <div className="wk__chips">{GROUPS.map((g) => <button key={g} className={group === g ? "on" : ""} onClick={() => setGroup(g)}>{g}</button>)}</div>
      <div className="wk__liblist">
        {list.map((e) => {
          const has = inDay.has(e.name.toLowerCase());
          return (
            <div key={e.name} className="wk__row wk__row--static">
              <img src={exerciseInfo(e.name).img} alt="" />
              <span><strong>{e.name}</strong><small>{e.group} · {e.equip} · {e.level}</small></span>
              {has ? <em className="wk__inplan">✓ In plan</em> : <button className="wk__use" onClick={() => use(e)}>{target ? "Use" : "Add"}</button>}
            </div>
          );
        })}
        {list.length === 0 && <p className="wk__empty-line">No exercises match “{text}”. Try another name or muscle.</p>}
      </div>
    </main>
  );
}

// ---------- 82 Workout settings ----------
function Toggle({ label, sub, on, onChange }) {
  return (
    <div className="wk__toggle">
      <span><strong>{label}</strong><small>{sub}</small></span>
      <button role="switch" aria-checked={on} aria-label={label} className={on ? "on" : ""} onClick={() => onChange(!on)}><i /></button>
    </div>
  );
}

export function WorkoutSettingsScreen() {
  const [s, setS] = useState(loadSettings);
  const set = (k, v) => setS((o) => { const n = { ...o, [k]: v }; saveSettings(n); return n; });
  return (
    <main className="fg-screen wk">
      <Header onBack={() => goBack("/plan")} />
      <h1 className="fg-h1 wk__titlegap">Workout settings</h1>
      <h2 className="wk__label">REST BETWEEN SETS</h2>
      <div className="wk__chips">{REST_CHOICES.map(([v, l]) => <button key={v} className={s.rest === v ? "on" : ""} onClick={() => set("rest", v)}>{l}</button>)}</div>
      <div className="wk__card">
        <Toggle label="Start rest timer automatically" sub="After you tick a set" on={s.autoRest} onChange={(v) => set("autoRest", v)} />
        <Toggle label="Sound and vibration" sub="When rest ends" on={s.sound} onChange={(v) => set("sound", v)} />
        <Toggle label="Keep screen on" sub="During a workout" on={s.keepAwake} onChange={(v) => set("keepAwake", v)} />
        <Toggle label="Countdown beeps" sub="3, 2, 1 before rest ends" on={s.countdown} onChange={(v) => set("countdown", v)} />
      </div>
      <h2 className="wk__label">WEIGHT STEP</h2>
      <div className="wk__chips">{STEP_CHOICES.map((v) => <button key={v} className={s.step === v ? "on" : ""} onClick={() => set("step", v)}>{v} kg</button>)}</div>
      <h2 className="wk__label">WARM-UP</h2>
      <div className="wk__card"><Toggle label="Suggest warm-up sets" sub="Lighter sets before your first heavy lift" on={s.warmup} onChange={(v) => set("warmup", v)} /></div>
    </main>
  );
}

// ---------- Workout history list ----------
export function HistoryScreen() {
  const workouts = useWorkouts();
  return (
    <main className="fg-screen wk">
      <Header onBack={() => goBack("/plan")} />
      <h1 className="fg-h1">Workout history</h1>
      <p className="wk__sub">{workouts ? `${workouts.length} workout${workouts.length === 1 ? "" : "s"}` : "Loading…"}</p>
      <div className="wk__liblist">
        {(workouts || []).map((w) => (
          <button key={w.id} className="wk__row" onClick={() => navigate(`/plan/history/${w.id}`)}>
            <img src={dayImage(w.title)} alt="" />
            <span><strong>{w.title}</strong><small>{shortDate(new Date(w.started_at))} · {Math.round(w.duration_s / 60)} min · {kg(w.volume_kg)}</small></span><i>›</i>
          </button>
        ))}
        {workouts?.length === 0 && <p className="wk__empty-line">No workouts yet. Finish a session and it will show up here.</p>}
      </div>
    </main>
  );
}

// ---------- 84 Past workout details ----------
const top = (sets) => sets.filter((s) => s.done && s.weight_kg > 0).reduce((b, s) => (!b || s.weight_kg > b.weight_kg || (s.weight_kg === b.weight_kg && s.reps > b.reps) ? s : b), null);

export function PastWorkoutScreen({ id, profile }) {
  const [w, setW] = useState(null);
  const [err, setErr] = useState("");
  const [open, setOpen] = useState(0);
  const all = useWorkouts();
  const [{ plan }] = usePlan();
  useEffect(() => { getWorkout(id).then(setW).catch((e) => setErr(e.status === 404 ? "This workout isn't available." : e.message)); }, [id]);
  if (err) return <main className="fg-screen wk"><Header onBack={() => goBack("/plan/history")} /><p className="fg-sub">{err}</p></main>;
  if (!w) return <main className="fg-screen wk"><Header onBack={() => goBack("/plan/history")} /><p className="fg-sub">Loading…</p></main>;

  const when = new Date(w.started_at);
  const before = (all || []).filter((x) => new Date(x.started_at) < when);
  const bestSet = (ex) => {
    const mine = top(ex.sets);
    if (!mine) return null;
    const prev = top(before.flatMap((x) => x.exercises.filter((e) => e.name.toLowerCase() === ex.name.toLowerCase()).flatMap((e) => e.sets)));
    return !prev || mine.weight_kg > prev.weight_kg || (mine.weight_kg === prev.weight_kg && mine.reps > prev.reps) ? mine : null;
  };
  const bests = all ? w.exercises.map(bestSet) : w.exercises.map(() => null);
  const newBests = bests.filter(Boolean).length;
  const minutes = Math.max(1, Math.round(w.duration_s / 60));
  const dayIdx = (plan?.plan?.days || []).findIndex((d) => (d.focus || d.day) === w.title);
  return (
    <main className="fg-screen wk">
      <Header onBack={() => goBack("/plan/history")} />
      <h1 className="fg-h1">{w.title}</h1>
      <p className="wk__sub">{when.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · {when.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</p>
      <div className="wk__tiles"><span><b>{minutes} min</b><small>Duration</small></span><span><b>{kg(w.volume_kg)}</b><small>Volume</small></span><span><b>{kcal(minutes, profile?.weight_kg)}</b><small>kcal (est.)</small></span></div>
      {(w.feeling || newBests > 0) && <div className="wk__feltrow">{w.feeling && <>Felt <em className="on">{FEEL[w.feeling]}</em></>}{newBests > 0 && <em>★ {newBests} new best{newBests > 1 ? "s" : ""}</em>}</div>}
      <h2 className="wk__label">EXERCISES</h2>
      <div className="wk__liblist">
        {w.exercises.map((ex, i) => {
          const done = ex.sets.filter((s) => s.done);
          const vol = done.reduce((a, s) => a + s.reps * s.weight_kg, 0);
          return (
            <div key={i} className="wk__past">
              <button className="wk__row wk__row--flat" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
                <img src={exerciseInfo(ex.name).img} alt="" />
                <span><strong>{ex.name}</strong><small>{done.length} sets{vol ? ` · ${kg(vol)}` : ""}{bests[i] && open !== i ? " · ★ Best" : ""}</small></span><i>{open === i ? "⌃" : "›"}</i>
              </button>
              {open === i && <ol className="wk__setlist">{ex.sets.map((s, j) => (
                <li key={j} className={s.done ? "" : "skip"}><b>{j + 1}</b><span>{s.reps} × {s.weight_kg ? `${s.weight_kg} kg` : "bodyweight"}{s.done ? "" : " · skipped"}</span>{bests[i] === s && <em>★ Best</em>}</li>
              ))}</ol>}
            </div>
          );
        })}
      </div>
      <button className="fg-btn fg-btn--outline wk__start" disabled={dayIdx < 0} onClick={() => navigate(`/plan/day/${dayIdx}`)}>{dayIdx < 0 ? "Not in your current plan" : "Repeat this workout"}</button>
    </main>
  );
}
