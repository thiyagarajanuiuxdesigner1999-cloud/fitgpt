import { useEffect, useRef, useState } from "react";
import logo from "../assets/opt/logo-small.webp";
import { createPlan, getPlans, saveWorkout } from "../api.js";
import { goBack, navigate } from "../ui/router.js";
import { GOAL_PLAN, LEVEL, benchVideo, dayImage, exerciseInfo, kcal, planHero, repTarget } from "./data.js";
import { beep, buzz, loadSettings, scheduleOf } from "./settings.js";
import { loadsArea, readPain } from "./adjust.js";
import "./workouts.css";
import "../musclelab/musclelab.css";

export const EQUIP = (p) => (p?.location === "home" && !(p?.equipment || []).some((e) => ["dumbbells", "barbell", "machines", "kettlebell"].includes(e)))
  ? "none" : (p?.equipment || []).some((e) => ["barbell", "machines"].includes(e)) ? "full_gym" : "dumbbells";

export function Header({ onBack, right }) {
  return (
    <header className="fg-header wk__header">
      <button className="fg-back" onClick={onBack} aria-label="Back">←</button>
      <img className="fg-logo" src={logo} alt="FITGPT" />
      <span className="wk__right">{right}</span>
    </header>
  );
}

export function usePlan() {
  const [state, setState] = useState({ loading: true, plan: null });
  const reload = () => getPlans().then((p) => setState({ loading: false, plan: p[0] || null })).catch(() => setState({ loading: false, plan: null }));
  useEffect(() => { reload(); }, []);
  return [state, reload];
}

// 21 Exercise Plans
export function PlanScreen({ profile, rebuild = false }) {
  const [{ loading, plan }, reload] = usePlan();
  const [week, setWeek] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(rebuild);

  async function generate() {
    setBusy(true); setError(""); setConfirm(false);
    try {
      await createPlan({ profile, days_per_week: profile?.days_per_week || 4, minutes_per_session: profile?.session_minutes || 45,
        equipment: EQUIP(profile), experience: profile?.experience || "beginner" });
      await reload();
    } catch (err) { setError(err.message); }
    setBusy(false);
  }

  const days = plan?.plan?.days || [];
  const todayIdx = scheduleOf(plan?.plan).indexOf((new Date().getDay() + 6) % 7); // Monday = 0
  const minutes = plan?.plan?.minutes || profile?.session_minutes || 45;
  return (
    <main className="fg-screen wk">
      <Header onBack={() => goBack("/")} />
      <div className="wk__titlebar">
        <div><h1 className="fg-h1">Exercise Plans</h1><p className="fg-sub">Follow a structured workout plan for your goal.</p></div>
      </div>
      {loading ? <p className="fg-sub">Loading your plan…</p> : !plan ? (
        <div className="wk__empty">
          <img src={planHero} alt="" />
          <h2>No plan yet</h2>
          <p>FITGPT builds a weekly plan from your goal, schedule and equipment.</p>
          {error && <p className="fg-error">{error}</p>}
          <button className="fg-btn fg-btn--primary" onClick={generate} disabled={busy}>{busy ? "Building your plan…" : "Create my plan"}</button>
        </div>
      ) : (<>
        <div className="wk__weeks" role="tablist">
          {[1, 2, 3, 4].map((w) => <button key={w} role="tab" aria-selected={week === w} className={week === w ? "on" : ""} onClick={() => setWeek(w)}>Week {w}</button>)}
        </div>
        {week > 1 && <p className="wk__note">Same sessions as week 1 — add a little weight or one rep each week.</p>}
        <div className="wk__current">
          <img src={planHero} alt="" />
          <div><small>CURRENT PLAN</small><strong>{GOAL_PLAN[profile?.goal] || "YOUR PLAN"}</strong><span>{days.length} days · {minutes} min sessions</span></div>
          <button className="wk__edit" onClick={() => navigate("/plan/edit")} aria-label="Edit plan">✎</button>
        </div>
        <div className="wk__tools">
          <button onClick={() => navigate("/plan/calendar")}><span aria-hidden="true">▦</span>Calendar</button>
          <button onClick={() => navigate("/plan/history")}><span aria-hidden="true">↺</span>History</button>
          <button onClick={() => navigate("/plan/settings")}><span aria-hidden="true">⚙</span>Settings</button>
        </div>
        <h2 className="wk__section">WORKOUT SCHEDULE</h2>
        <div className="wk__days">
          {days.map((d, i) => (
            <button key={i} className="wk__day" onClick={() => navigate(`/plan/day/${i}`)}>
              <img src={dayImage(d.focus, i)} alt="" />
              <span className="wk__daytext">
                <strong>DAY {i + 1} {i === todayIdx && week === 1 && <em>TODAY</em>}</strong>
                <small>{d.focus || d.day}</small>
                <span className="wk__meta">⏱ {minutes} min · {d.exercises.length} exercises</span>
              </span>
              <span className="wk__go">›</span>
            </button>
          ))}
        </div>
        {error && <p className="fg-error">{error}</p>}
      </>)}
      {confirm && (
        <div className="sheet__scrim" onClick={() => setConfirm(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <i className="sheet__grab" /><h2>Rebuild your plan?</h2>
            <p>FITGPT will create a fresh plan from your current goal, days and equipment. Your workout history stays.</p>
            <button className="fg-btn fg-btn--primary" onClick={generate} disabled={busy}>{busy ? "Building…" : "Rebuild plan"}</button>
            <button className="fg-btn fg-btn--glass" onClick={() => setConfirm(false)}>Cancel</button>
          </div>
        </div>
      )}
    </main>
  );
}

// 23 Workout session overview
export function SessionScreen({ dayIndex, profile }) {
  const [{ loading, plan }] = usePlan();
  const day = plan?.plan?.days?.[dayIndex];
  const pain = readPain();
  const paused = pain && day ? day.exercises.filter((e) => loadsArea(e.name, pain.area)).length : 0;
  if (loading) return <main className="fg-screen wk"><Header onBack={() => goBack("/plan")} /><p className="fg-sub">Loading…</p></main>;
  if (!day) return <main className="fg-screen wk"><Header onBack={() => navigate("/plan")} /><p className="fg-sub">This workout isn't in your current plan.</p></main>;
  return (
    <main className="fg-screen wk">
      <Header onBack={() => goBack("/plan")} />
      <p className="wk__eyebrow">WORKOUT SESSION</p>
      <h1 className="fg-h1">{day.focus || day.day}</h1>
      <p className="wk__sub">{day.exercises.length} Exercises · ~{plan.plan.minutes || profile?.session_minutes || 45} min · {LEVEL[profile?.experience] || "Moderate"}</p>
      <div className="wk__progress"><span className="wk__ring" style={{ "--p": 0 }}><b>0%</b></span>
        <div><strong>Workout Progress</strong><small>0 / {day.exercises.length} Exercises</small></div></div>
      {pain && paused > 0 && (
        <div className="pa__flag"><span>⚠ {pain.area} pain: {paused} exercise{paused > 1 ? "s" : ""} here load{paused > 1 ? "" : "s"} it.</span>
          <button className="wk__link" onClick={() => navigate(`/plan/change?reason=pain&day=${dayIndex}`)}>Adjust</button></div>
      )}
      <div className="wk__exlist">
        {day.exercises.map((ex, i) => (
          <button key={i} className="wk__ex" onClick={() => navigate(`/plan/ex/${dayIndex}/${i}`)}>
            <img src={exerciseInfo(ex.name).img} alt="" />
            <span className="wk__extext">
              <strong>{ex.name}</strong><small>{ex.sets} Sets • {ex.reps} Reps{pain && loadsArea(ex.name, pain.area) ? <em className="pa__paused"> · paused ({pain.area.toLowerCase()})</em> : null}</small>
              <span className="wk__sets">{Array.from({ length: ex.sets }, (_, s) => <span key={s}><i />Set {s + 1}</span>)}</span>
            </span>
            <span className="wk__go wk__go--plain">›</span>
          </button>
        ))}
      </div>
      <button className="fg-btn fg-btn--primary wk__start" onClick={() => navigate(`/plan/day/${dayIndex}/go`)}>▶  Start Workout</button>
      <div className="pa__links">
        <button className="wk__link" onClick={() => navigate(`/plan/change?reason=tired&day=${dayIndex}`)}>Feeling tired?</button>
        <button className="wk__link" onClick={() => navigate(`/plan/pain?day=${dayIndex}`)}>Report pain</button>
      </div>
    </main>
  );
}

// 22 Exercise details
export function ExerciseScreen({ dayIndex, exIndex }) {
  const [{ plan }] = usePlan();
  const [tab, setTab] = useState("Overview");
  const ex = plan?.plan?.days?.[dayIndex]?.exercises?.[exIndex];
  if (!ex) return <main className="fg-screen wk"><Header onBack={() => goBack("/plan")} /><p className="fg-sub">Loading…</p></main>;
  const info = exerciseInfo(ex.name);
  const isBench = /bench/i.test(ex.name);
  return (
    <main className="fg-screen wk">
      <Header onBack={() => goBack(`/plan/day/${dayIndex}`)} />
      <h1 className="fg-h1">{ex.name}</h1>
      <p className="wk__sub">{info.muscles.join(", ")}</p>
      <div className="wk__hero"><img src={isBench ? benchVideo : info.img} alt="" /></div>
      <div className="wk__tabs" role="tablist">
        {["Overview", "Muscles", "Tips"].map((t) => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>{t}</button>)}
      </div>
      {tab === "Overview" && <p className="wk__body">{info.how}</p>}
      {tab === "Muscles" && <p className="wk__body">Works: {info.muscles.join(", ")}.</p>}
      {tab === "Tips" && <p className="wk__body">Warm up with 1–2 light sets. Use a weight you can lift for {ex.reps} reps with 1–2 reps left in the tank. Stop if you feel sharp pain.</p>}
      <div className="wk__stats">
        <span><small>Sets</small><b>{ex.sets}</b></span><span><small>Reps</small><b>{ex.reps}</b></span><span><small>Rest</small><b>{ex.rest_seconds} sec</b></span>
      </div>
      {info.muscleImages.length > 0 && (<>
        <h2 className="wk__h2">Target Muscles</h2>
        <div className="wk__muscles">{info.muscleImages.map((m) => <figure key={m.name}><img src={m.img} alt="" /><figcaption>{m.name}</figcaption></figure>)}</div>
      </>)}
      <button className="fg-btn fg-btn--primary wk__start" onClick={() => navigate(`/plan/day/${dayIndex}/go`)}>▶  Start this workout</button>
      <button className="fg-btn fg-btn--outline wk__ask" onClick={() => navigate(`/coach/chat?q=${encodeURIComponent(`Give me form cues and common mistakes for ${ex.name}.`)}`)}>Ask the AI Coach about form</button>
    </main>
  );
}

const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
const KEY = "fitgpt-active-workout";

// 24 Active workout · 25 Rest timer · 26 Summary · 27 Achievement
export function WorkoutRunner({ dayIndex, profile, quick = null }) {
  const [{ loading, plan }] = usePlan();
  // `quick` is a one-off session (Muscle Lab, adjusted plan) that isn't one of the plan's days
  const day = quick || plan?.plan?.days?.[dayIndex];
  const [state, setState] = useState(() => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s?.dayIndex === dayIndex ? s : null; } catch { return null; } });
  const [rest, setRest] = useState(null); // seconds left
  const [paused, setPaused] = useState(false);
  const [quit, setQuit] = useState(false);
  const [phase, setPhase] = useState("run"); // run | summary | saving | done
  const [result, setResult] = useState(null);
  const [feeling, setFeeling] = useState("right");
  const [err, setErr] = useState("");
  const [settings] = useState(loadSettings);
  const tick = useRef(null);
  const prevRest = useRef(null);

  useEffect(() => {
    if (!day || state) return;
    setState({ dayIndex, startedAt: new Date().toISOString(), current: 0,
      exercises: day.exercises.map((e) => ({ name: e.name, rest: e.rest_seconds, target: e.reps, weight: 0, sets: Array.from({ length: e.sets }, () => ({ reps: repTarget(e.reps), done: false })) })) });
  }, [day]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (state && phase === "run") { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* optional */ } } }, [state, phase]);
  useEffect(() => {
    if (rest == null || paused) return undefined;
    tick.current = setInterval(() => setRest((r) => (r <= 1 ? null : r - 1)), 1000);
    return () => clearInterval(tick.current);
  }, [rest == null, paused]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { // countdown beeps and the end-of-rest alert
    const prev = prevRest.current;
    prevRest.current = rest;
    if (rest != null && rest <= 3 && rest > 0 && settings.countdown && settings.sound) beep(90, 660);
    if (rest == null && prev === 1 && settings.sound) { beep(420, 880); buzz([200, 80, 200]); }
  }, [rest]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { // keep the screen on while training
    if (!settings.keepAwake || phase !== "run" || !navigator.wakeLock) return undefined;
    let lock = null;
    const grab = () => { if (document.visibilityState === "visible") navigator.wakeLock.request("screen").then((l) => { lock = l; }).catch(() => {}); };
    grab();
    document.addEventListener("visibilitychange", grab);
    return () => { document.removeEventListener("visibilitychange", grab); lock?.release().catch(() => {}); };
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  if ((loading && !quick) || !state) return <main className="fg-screen wk"><Header onBack={() => goBack("/plan")} /><p className="fg-sub">{loading || day ? "Loading…" : "This workout isn't in your current plan."}</p></main>;

  const ex = state.exercises[state.current];
  const doneCount = state.exercises.filter((e) => e.sets.every((s) => s.done)).length;
  const update = (fn) => setState((s) => { const n = structuredClone(s); fn(n); return n; });
  const minutes = Math.max(1, Math.round((Date.now() - new Date(state.startedAt)) / 60000));
  const allSets = state.exercises.flatMap((e) => e.sets.map((s) => ({ ...s, weight: e.weight })));
  const setsDone = allSets.filter((s) => s.done).length;
  const setsAll = allSets.length;
  const volume = allSets.filter((s) => s.done).reduce((a, s) => a + s.reps * s.weight, 0);

  function toggleSet(i) {
    const wasDone = ex.sets[i].done;
    update((n) => { n.exercises[n.current].sets[i].done = !wasDone; });
    if (!wasDone && settings.autoRest) setRest(settings.rest || ex.rest || 60);
  }

  async function finish() {
    setPhase("saving"); setErr("");
    const payload = { title: day.focus || day.day, started_at: state.startedAt, duration_s: Math.round((Date.now() - new Date(state.startedAt)) / 1000), feeling,
      exercises: state.exercises.filter((e) => e.sets.some((s) => s.done)).map((e) => ({ name: e.name, sets: e.sets.map((s) => ({ reps: s.reps, weight_kg: e.weight, done: s.done })) })) };
    try {
      const r = await saveWorkout(payload);
      try { localStorage.removeItem(KEY); } catch { /* optional */ }
      if (!r.new_bests?.length) { navigate("/", { replace: true }); return; }
      setResult(r); setPhase("done");
    } catch (e) { setErr(e.message); setPhase("summary"); }
  }

  // 27 Achievement
  if (phase === "done") {
    const best = result.new_bests[0];
    return (
      <main className="fg-screen wk wk--center">
        <Header onBack={() => navigate("/")} />
        <div className="wk__achv">
          <span className="status__ring">★</span>
          <h2>New personal best!</h2>
          <p>{best.exercise} · {best.weight_kg} kg for {best.reps} reps</p>
          <div className="wk__achvstats"><span><b>{result.streak_days}</b><small>Day streak</small></span><span><b>{result.new_bests.length}</b><small>New bests</small></span></div>
        </div>
        <div className="status__actions">
          {navigator.share && <button className="fg-btn fg-btn--primary" onClick={() => navigator.share({ title: "FITGPT", text: `New personal best: ${best.exercise} ${best.weight_kg} kg × ${best.reps} 💪 #FITGPT` }).catch(() => {})}>Share achievement</button>}
          <button className="fg-btn fg-btn--outline" onClick={() => navigate("/", { replace: true })}>Back to home</button>
        </div>
      </main>
    );
  }

  // 26 Workout complete
  if (phase === "summary" || phase === "saving") {
    const done = state.exercises.filter((e) => e.sets.some((s) => s.done));
    return (
      <main className="fg-screen wk">
        <Header onBack={() => setPhase("run")} />
        <h1 className="fg-h1">Workout complete</h1>
        <p className="wk__sub">{day.focus || day.day}</p>
        <div className="wk__tiles"><span><b>{minutes}</b><small>Minutes</small></span><span><b>{kcal(minutes, profile?.weight_kg)}</b><small>kcal (est.)</small></span><span><b>{done.length}/{state.exercises.length}</b><small>Exercises</small></span></div>
        {done.map((e) => <div key={e.name} className="wk__donerow"><span><strong>{e.name}</strong><small>{e.sets.filter((s) => s.done).length} sets{e.weight ? ` · ${e.weight} kg` : ""}</small></span><i>✓</i></div>)}
        <div className="wk__feel"><strong>How did it feel?</strong><small>Your answer helps plan the next session.</small></div>
        <div className="wk__chips">{[["easy", "Easy"], ["right", "Just right"], ["hard", "Hard"]].map(([v, l]) => <button key={v} className={feeling === v ? "on" : ""} onClick={() => setFeeling(v)}>{l}</button>)}</div>
        {err && <p className="fg-error">{err}</p>}
        <button className="fg-btn fg-btn--primary wk__start" onClick={finish} disabled={phase === "saving" || done.length === 0}>{phase === "saving" ? "Saving…" : done.length ? "Finish" : "Complete at least one set"}</button>
      </main>
    );
  }

  // 25 Rest timer
  if (rest != null) {
    const next = ex.sets.findIndex((s) => !s.done);
    return (
      <main className="fg-screen wk wk--center">
        <Header onBack={() => setRest(null)} />
        <h1 className="fg-h1 wk__resttitle">Rest</h1>
        <p className="wk__sub">{ex.name} · {next >= 0 ? `Set ${next + 1} of ${ex.sets.length} next` : "Next exercise up"}</p>
        <div className="wk__achv"><span className="status__ring wk__count">{rest}</span><h2>seconds left</h2><p>Breathe and get ready</p></div>
        {next >= 0 && <div className="wk__nextset"><span><strong>Next set</strong><small>{ex.target} reps</small></span>{ex.weight > 0 && <b>{ex.weight} kg</b>}</div>}
        <div className="status__actions">
          <button className="fg-btn fg-btn--primary" onClick={() => setRest(null)}>Skip rest</button>
          <button className="fg-btn fg-btn--outline" onClick={() => setRest((r) => r + 15)}>Add 15 seconds</button>
        </div>
      </main>
    );
  }

  // 24 Active workout
  const info = exerciseInfo(ex.name);
  const nextEx = state.exercises[state.current + 1];
  const go = (i) => update((n) => { n.current = Math.min(Math.max(i, 0), n.exercises.length - 1); });
  return (
    <main className="fg-screen wk">
      <Header onBack={() => setQuit(true)} right={<button className="wk__gear" onClick={() => navigate("/plan/settings")} aria-label="Workout settings">⚙</button>} />
      <p className="wk__eyebrow">ACTIVE WORKOUT</p>
      <div className="wk__activehead"><h1 className="fg-h1">{ex.name}</h1><span className="wk__daypill">{day.focus || day.day}</span></div>
      <p className="wk__sub">Set {Math.min(ex.sets.filter((s) => s.done).length + 1, ex.sets.length)} of {ex.sets.length} · {ex.target} Reps</p>
      <div className="wk__bars">{state.exercises.map((e, i) => <i key={i} className={i < state.current || e.sets.every((s) => s.done) ? "done" : i === state.current ? "on" : ""} />)}<small>{state.current + 1} / {state.exercises.length} Exercises</small></div>
      <div className="wk__hero wk__hero--sm"><img src={/bench/i.test(ex.name) ? info.img : info.img} alt="" /></div>
      <div className="wk__stats wk__stats--3">
        <span><small>Primary Muscle</small><b>{info.muscles[0]}</b></span>
        <span><small>Weight (kg)</small><span className="wk__step">
          <button onClick={() => update((n) => { const e = n.exercises[n.current]; e.weight = Math.max(0, +(e.weight - settings.step).toFixed(2)); })} aria-label="Less weight">−</button>
          <b>{ex.weight}</b>
          <button onClick={() => update((n) => { const e = n.exercises[n.current]; e.weight = +(e.weight + settings.step).toFixed(2); })} aria-label="More weight">+</button></span></span>
        <span><small>Reps</small><b>{ex.target}</b></span>
      </div>
      {settings.warmup && state.current === 0 && !ex.sets.some((s) => s.done) && (
        <p className="wk__warm"><b>Warm up first:</b> {ex.weight > 0
          ? `8 reps at ${Math.round(ex.weight * 0.5 / settings.step) * settings.step} kg, then 4 reps at ${Math.round(ex.weight * 0.7 / settings.step) * settings.step} kg.`
          : "1–2 light sets of 8–10 reps before your working sets."}</p>
      )}
      <div className="wk__setrows">
        {ex.sets.map((s, i) => (
          <div key={i} className={`wk__setrow${!s.done && ex.sets.findIndex((x) => !x.done) === i ? " on" : ""}${s.done ? " done" : ""}`}>
            <strong>Set {i + 1}</strong><small>{ex.target} Reps</small>
            <span className="wk__step">
              <button onClick={() => update((n) => { const st = n.exercises[n.current].sets[i]; st.reps = Math.max(0, st.reps - 1); })} aria-label={`Fewer reps set ${i + 1}`}>−</button>
              <b>{s.reps}</b>
              <button onClick={() => update((n) => { n.exercises[n.current].sets[i].reps += 1; })} aria-label={`More reps set ${i + 1}`}>+</button>
            </span>
            <button className={`wk__check${s.done ? " on" : ""}`} onClick={() => toggleSet(i)} aria-label={s.done ? `Undo set ${i + 1}` : `Complete set ${i + 1}`}>✓</button>
          </div>
        ))}
      </div>
      {nextEx && <button className="wk__next" onClick={() => go(state.current + 1)}><img src={exerciseInfo(nextEx.name).img} alt="" /><span><small>Next</small><strong>{nextEx.name}</strong></span><i>›</i></button>}
      <div className="wk__controls">
        <button onClick={() => go(state.current - 1)} disabled={state.current === 0} aria-label="Previous exercise">⏮</button>
        <button className="fg-btn fg-btn--primary" onClick={() => (doneCount === state.exercises.length || !nextEx ? setPhase("summary") : setPaused(!paused))}>
          {doneCount === state.exercises.length || !nextEx ? "Finish Workout" : paused ? "▶ Resume" : "❚❚ Pause"}
        </button>
        <button onClick={() => (nextEx ? go(state.current + 1) : setPhase("summary"))} aria-label="Next exercise">⏭</button>
      </div>
      {paused && <div className="sheet__scrim" onClick={() => setPaused(false)}><div className="sheet"><i className="sheet__grab" /><h2>Paused</h2><p>Take your time.</p><button className="fg-btn fg-btn--primary" onClick={() => setPaused(false)}>Resume</button></div></div>}
      {quit && (
        <div className="sheet__scrim" onClick={() => setQuit(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <i className="sheet__grab" /><span className="sheet__icon" aria-hidden="true">❚❚</span><h2>End this workout?</h2>
            <p>You have done {setsDone} of {setsAll} sets in {minutes} min. Save what you did, or discard this session.</p>
            <div className="wk__tiles wk__tiles--sheet"><span><b>{setsDone}/{setsAll}</b><small>Sets</small></span><span><b>{minutes} min</b><small>Time</small></span><span><b>{Math.round(volume).toLocaleString("en-IN")} kg</b><small>Volume</small></span></div>
            <button className="fg-btn fg-btn--primary" onClick={() => { setQuit(false); setPhase("summary"); }}>Save and finish</button>
            <button className="fg-btn fg-btn--danger" onClick={() => { try { localStorage.removeItem(KEY); } catch { /* optional */ } navigate("/plan", { replace: true }); }}>Discard workout</button>
            <button className="fg-btn fg-btn--glass" onClick={() => setQuit(false)}>Keep going</button>
          </div>
        </div>
      )}
    </main>
  );
}
