import { useEffect, useMemo, useRef, useState } from "react";
import { addCustomFood, analyzeMeal, deleteMeal, deleteWater, getMealPlan, getNutritionDay, getNutritionDays, getRecentFoods,
  logMeal, logWater, saveProfile, searchFoods, updateMeal } from "../api.js";
import { goBack, navigate } from "../ui/router.js";
import { Header } from "../workouts/Workouts.jsx";
import { GOAL_PLAN } from "../workouts/data.js";
import { MEALS, MEAL_IMG, MEAL_LABEL, addDays, clearDraft, compressImage, fromIso, iso, mealNow, n0, newDraft, portionText,
  qtyLabel, readDraft, sumItems, writeDraft } from "./util.js";
import "./nutrition.css";

const Loading = ({ back = "/nutrition" }) => <main className="fg-screen nu"><Header onBack={() => goBack(back)} /><p className="fg-sub">Loading…</p></main>;
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const g = (v) => `${Math.round(v || 0)} g`;

function useDay(day) {
  const [state, setState] = useState({ data: null, error: "" });
  const load = () => getNutritionDay(day).then((data) => setState({ data, error: "" })).catch((e) => setState({ data: null, error: e.message }));
  useEffect(() => { load(); }, [day]); // eslint-disable-line react-hooks/exhaustive-deps
  return [state, load];
}

function Tiles({ t, kcalTone = true }) {
  return (
    <div className="nu__tiles">
      <span><b className={kcalTone ? "or" : ""}>{n0(t.kcal)}</b><small>kcal</small></span>
      <span><b>{g(t.protein_g)}</b><small>Protein</small></span>
      <span><b>{g(t.carbs_g)}</b><small>Carbs</small></span>
      <span><b>{g(t.fat_g)}</b><small>Fats</small></span>
    </div>
  );
}

function startManual(meal) { writeDraft(newDraft({ meal: meal || mealNow() })); navigate("/nutrition/search"); }

// ---------- 28 Nutrition dashboard (Today · Plan · Meals · Insights) ----------
export function NutritionScreen({ profile, tab = "today", day }) {
  const today = iso();
  const d = day || today;
  const tabs = [["today", "Today"], ["plan", "Plan"], ["meals", "Meals"], ["insights", "Insights"]];
  return (
    <main className="fg-screen nu">
      <Header onBack={() => goBack("/")} right={<button className="wk__gear" onClick={() => navigate("/nutrition/targets")} aria-label="Nutrition targets">⚙</button>} />
      <p className="nu__eyebrow">Nutrition</p>
      <h1 className="fg-h1">{tab === "plan" ? "Your Meal Plan" : tab === "insights" ? "Nutrition Insights" : tab === "meals" ? "Meal history" : "Nutrition Dashboard"}</h1>
      <p className="nu__sub">{tab === "plan" ? `Personalised nutrition for your goal` : tab === "insights" ? "Track and improve your nutrition with AI" : "Track your diet, calories and macros"}</p>
      <div className="wk__chips nu__tabs" role="tablist">
        {tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => navigate(`/nutrition?tab=${k}`, { replace: true })}>{l}</button>)}
      </div>
      {tab === "today" && <TodayTab day={d} isToday={d === today} profile={profile} />}
      {tab === "plan" && <PlanTab profile={profile} />}
      {tab === "meals" && <MealsTab />}
      {tab === "insights" && <InsightsTab profile={profile} />}
    </main>
  );
}

function insightFor(data, isToday) {
  const t = data.targets; const s = data.totals; const h = new Date().getHours();
  if (!data.meals.length) return { title: "Start with breakfast", body: "Log your first meal and FITGPT will track calories and macros for you.", q: "What's a good high-protein Indian breakfast for my goal?" };
  const proteinLeft = Math.round(t.protein_g - s.protein_g);
  if (s.kcal > t.kcal * 1.1) return { title: "Over today's target", body: `You're ${n0(s.kcal - t.kcal)} kcal over. Keep dinner light with vegetables and protein.`, q: "Suggest a light, high-protein dinner." };
  if (isToday && h >= 15 && proteinLeft > 20) return { title: "Protein is behind", body: `You've had ${n0(s.protein_g)} g of ${t.protein_g} g. Add ${proteinLeft} g more — curd, paneer, eggs or whey.`, q: `Give me easy ways to add ${proteinLeft} g of protein today.` };
  return { title: "On track", body: `You've logged ${n0(s.kcal)} of ${n0(t.kcal)} kcal (${pct(s.kcal, t.kcal)}%). Keep it up.`, q: "How can I plan tomorrow's meals for my goal?" };
}

function TodayTab({ day, isToday }) {
  const [{ data, error }, reload] = useDay(day);
  if (error) return <p className="fg-error">{error}</p>;
  if (!data) return <p className="fg-sub">Loading…</p>;
  const t = data.targets; const s = data.totals;
  const tip = insightFor(data, isToday);
  const byMeal = MEALS.map((m) => ({ m, logs: data.meals.filter((x) => x.meal === m) }));
  const openMeal = (x) => { writeDraft({ id: x.id, day: x.day, meal: x.meal, source: x.source, items: x.items }); navigate("/nutrition/meal"); };
  const quickWater = async () => { await logWater(day, 250).catch(() => {}); reload(); };
  return (<>
    {!isToday && <p className="nu__dayline">{fromIso(day).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })} · <button className="wk__link" onClick={() => navigate("/nutrition", { replace: true })}>Back to today</button></p>}
    <section className="nu__summary">
      <div className="nu__ring" style={{ "--p": Math.min(100, pct(s.kcal, t.kcal)) }}><b>{n0(s.kcal)}</b><small>/ {n0(t.kcal)} kcal</small></div>
      <div className="nu__macros">
        {[["Protein", s.protein_g, t.protein_g, "p"], ["Carbs", s.carbs_g, t.carbs_g, "c"], ["Fats", s.fat_g, t.fat_g, "f"]].map(([l, a, b, k]) => (
          <div key={l} className={`nu__macro nu__macro--${k}`}><span><strong>{l}</strong><small>{Math.round(a)} / {b} g</small></span><i><em style={{ width: `${Math.min(100, pct(a, b))}%` }} /></i><b>{pct(a, b)}%</b></div>
        ))}
      </div>
    </section>
    <button className="nu__insight" onClick={() => navigate(`/coach/chat?q=${encodeURIComponent(tip.q)}`)}>
      <span className="nu__spark" aria-hidden="true">✦</span><span><strong>FitGPT AI Insight · {tip.title}</strong><small>{tip.body}</small></span><i>›</i>
    </button>
    <div className="nu__water">
      <button className="nu__waterinfo" onClick={() => navigate("/nutrition/water")}><span aria-hidden="true">💧</span><span><strong>Water</strong><small>{(data.water_ml / 1000).toFixed(1)} of {(t.water_ml / 1000).toFixed(1)} L</small></span>
        <i><em style={{ width: `${Math.min(100, pct(data.water_ml, t.water_ml))}%` }} /></i></button>
      {isToday && <button className="nu__plus" onClick={quickWater} aria-label="Add 250 ml of water">+250 ml</button>}
    </div>
    <div className="nu__h2row"><h2 className="nu__h2">{isToday ? "Today's Meals" : "Meals"}</h2><span>{n0(s.kcal)} kcal</span></div>
    <div className="nu__meals">
      {byMeal.map(({ m, logs }) => logs.length ? logs.map((x) => (
        <button key={x.id} className="nu__meal" onClick={() => openMeal(x)}>
          <img src={MEAL_IMG[m]} alt="" />
          <span className="nu__mealtext"><strong>{MEAL_LABEL[m]}</strong><small>{x.items.map((i) => i.name).join(" + ")}</small>
            <span className="nu__pills"><em className="p">P {g(x.totals.protein_g)}</em><em className="c">C {g(x.totals.carbs_g)}</em><em className="f">F {g(x.totals.fat_g)}</em></span></span>
          <span className="nu__mealk"><b>{n0(x.totals.kcal)}</b><small>kcal</small><i className="on">✓</i></span>
        </button>
      )) : (
        <button key={m} className="nu__meal nu__meal--empty" onClick={() => startManual(m)}>
          <img src={MEAL_IMG[m]} alt="" />
          <span className="nu__mealtext"><strong>{MEAL_LABEL[m]}</strong><small>Not logged yet</small></span>
          <span className="nu__mealk"><i>+</i></span>
        </button>
      ))}
    </div>
    <div className="nu__actions">
      <button className="fg-btn fg-btn--outline" onClick={() => navigate("/nutrition/camera")}>📷  Log meal by photo</button>
      <button className="fg-btn fg-btn--glass" onClick={() => startManual()}>＋  Enter manually</button>
    </div>
  </>);
}

const choiceKey = (day) => `fitgpt-meal-choice-${day}`;
const readChoice = (day) => { try { return JSON.parse(localStorage.getItem(choiceKey(day)) || "{}"); } catch { return {}; } };

function PlanTab({ profile }) {
  const [day, setDay] = useState(iso());
  const [plan, setPlan] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => { setPlan(null); getMealPlan(day).then(setPlan).catch((e) => setErr(e.message)); }, [day]);
  const days = Array.from({ length: 6 }, (_, i) => addDays(new Date(), i));
  const choice = readChoice(day);
  return (<>
    <div className="nu__days">
      {days.map((x) => { const k = iso(x); return (
        <button key={k} className={k === day ? "on" : ""} onClick={() => setDay(k)}><small>{x.toLocaleDateString("en-GB", { weekday: "short" })}</small><b>{String(x.getDate()).padStart(2, "0")}</b></button>
      ); })}
    </div>
    {err && <p className="fg-error">{err}</p>}
    {!plan ? <p className="fg-sub">Loading…</p> : (<>
      <div className="nu__plancard">
        <span><strong>{(GOAL_PLAN[profile?.goal] || "Your plan").replace(" PLAN", "").toLowerCase().replace(/^\w/, (c) => c.toUpperCase())} plan</strong>
          <small>{n0(plan.targets.kcal)} kcal · {plan.targets.protein_g} g protein</small>
          <em>{profile?.diet === "veg" ? "Vegetarian" : "High protein"} · Balanced carbs</em></span>
        <img src={MEAL_IMG.lunch} alt="" />
      </div>
      <div className="nu__h2row"><h2 className="nu__h2">Meal Schedule</h2><button className="wk__link" onClick={() => navigate("/nutrition/targets")}>✎ Targets</button></div>
      <ol className="nu__timeline">
        {plan.meals.map((m) => { const o = m.options[(choice[m.meal] || 0) % m.options.length]; return (
          <li key={m.meal}><time>{m.time}</time>
            <button className="nu__meal nu__meal--plan" onClick={() => navigate(`/nutrition/plan/${m.meal}?day=${day}`)}>
              <img src={MEAL_IMG[m.meal]} alt="" /><span className="nu__mealtext"><strong>{MEAL_LABEL[m.meal]}</strong><small>{o.items.map((i) => i.name).join(" + ")}</small></span>
              <span className="nu__mealk"><b>{n0(o.totals.kcal)}</b><small>kcal</small></span><i className="nu__go">›</i>
            </button></li>
        ); })}
      </ol>
      <div className="nu__tiles nu__tiles--3"><span><b>{n0(plan.targets.kcal)}</b><small>Kcal target</small></span><span><b>{plan.targets.protein_g} g</b><small>Protein</small></span><span><b>4</b><small>Meals</small></span></div>
      <p className="nu__note">Portions are scaled to your targets. Values are estimates — adjust to your appetite and talk to a dietitian for medical diets.</p>
    </>)}
  </>);
}

function MealsTab() {
  const [rows, setRows] = useState(null);
  useEffect(() => { getNutritionDays(iso(), 14).then((r) => setRows(r.reverse())).catch(() => setRows([])); }, []);
  const [{ data }] = useDay(iso());
  if (!rows || !data) return <p className="fg-sub">Loading…</p>;
  const target = data.targets.kcal;
  return (
    <div className="nu__history">
      {rows.map((r) => (
        <button key={r.day} className="nu__histrow" onClick={() => navigate(`/nutrition?tab=today&day=${r.day}`)}>
          <span><strong>{r.day === iso() ? "Today" : fromIso(r.day).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}</strong>
            <small>{r.meals ? `${r.meals} meal${r.meals > 1 ? "s" : ""} · ${g(r.protein_g)} protein` : "Nothing logged"}</small></span>
          <span className="nu__histbar"><i><em style={{ width: `${Math.min(100, pct(r.kcal, target))}%` }} /></i><b>{n0(r.kcal)} kcal</b></span>
        </button>
      ))}
    </div>
  );
}

const WEEK_KEY = () => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return `fitgpt-nutrition-actions-${iso(d)}`; };

function InsightsTab({ profile }) {
  const [rows, setRows] = useState(null);
  const [{ data }] = useDay(iso());
  const [done, setDone] = useState(() => { try { return JSON.parse(localStorage.getItem(WEEK_KEY()) || "{}"); } catch { return {}; } });
  useEffect(() => { getNutritionDays(iso(), 14).then(setRows).catch(() => setRows([])); }, []);
  if (!rows || !data) return <p className="fg-sub">Loading…</p>;
  const t = data.targets;
  const week = rows.slice(7); const prev = rows.slice(0, 7);
  const avg = (rs, k) => { const l = rs.filter((r) => r.meals); return l.length ? l.reduce((a, r) => a + r[k], 0) / l.length : 0; };
  const aK = avg(week, "kcal"), aP = avg(week, "protein_g"), pK = avg(prev, "kcal"), pP = avg(prev, "protein_g");
  const logged = week.filter((r) => r.meals).length;
  const sums = week.reduce((a, r) => ({ p: a.p + r.protein_g * 4, c: a.c + r.carbs_g * 4, f: a.f + r.fat_g * 9 }), { p: 0, c: 0, f: 0 });
  const all = sums.p + sums.c + sums.f || 1;
  const dist = [["Protein", sums.p, "p"], ["Carbs", sums.c, "c"], ["Fats", sums.f, "f"]];
  const pg = Math.round(sums.p / 4 / Math.max(1, logged)), cg = Math.round(sums.c / 4 / Math.max(1, logged)), fg = Math.round(sums.f / 9 / Math.max(1, logged));
  const rec = !logged ? "Log your meals for a few days and FITGPT will spot patterns for you."
    : aP < t.protein_g * 0.85 ? `You're about ${Math.round(t.protein_g - aP)} g short on protein each day. Add a protein-rich snack like curd, paneer or whey.`
      : aK > t.kcal * 1.1 ? "You're eating above your target most days. Smaller rice or roti portions at dinner will help."
        : aK < t.kcal * 0.8 ? "You're well under your calorie target. Add a snack so you have energy to train and recover."
          : "Great week — calories and protein are close to target. Keep the same routine.";
  const actions = [`Reach ${(t.water_ml / 1000).toFixed(1)} L of water daily`, `Reach ${t.protein_g} g protein on 5 days`, "Log every meal for 7 days", "Eat 2 servings of vegetables daily"];
  const toggle = (i) => setDone((o) => { const n = { ...o, [i]: !o[i] }; try { localStorage.setItem(WEEK_KEY(), JSON.stringify(n)); } catch { /* optional */ } return n; });
  const diff = (a, b, unit) => (!b ? "—" : `${a - b >= 0 ? "+" : "−"}${n0(Math.abs(a - b))} ${unit}`);
  return (<>
    <section className="nu__summary">
      <div className="nu__ring" style={{ "--p": Math.min(100, pct(aK, t.kcal)) }}><b>{pct(aK, t.kcal)}%</b><small>Goal achieved</small></div>
      <div className="nu__ins">
        <span><small>Avg. intake</small><strong>{n0(aK)} / {n0(t.kcal)} kcal</strong></span>
        <span><small>Avg. protein</small><strong>{Math.round(aP)} / {t.protein_g} g</strong></span>
        <span><small>Goal</small><strong className="or">{(GOAL_PLAN[profile?.goal] || "Balanced").replace(" PLAN", "").toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}</strong></span>
      </div>
    </section>
    <div className="nu__two">
      <section className="nu__box"><h3>Macro distribution</h3>
        <div className="nu__donut" style={{ "--a": `${(sums.p / all) * 100}%`, "--b": `${((sums.p + sums.c) / all) * 100}%` }}><b>{n0(aK)}</b><small>kcal</small></div>
        {dist.map(([l, v, k]) => <p key={l} className={`nu__leg nu__leg--${k}`}><i />{l}<b>{Math.round((v / all) * 100)}%</b></p>)}
        <p className="nu__muted">{pg} g · {cg} g · {fg} g a day</p>
      </section>
      <section className="nu__box"><h3>Weekly consistency</h3>
        <div className="nu__bars">{week.map((r) => <span key={r.day} title={`${r.day}: ${n0(r.kcal)} kcal`}><i style={{ height: `${Math.min(100, pct(r.kcal, t.kcal))}%` }} className={r.kcal > t.kcal * 1.1 ? "over" : ""} /><small>{fromIso(r.day).toLocaleDateString("en-GB", { weekday: "narrow" })}</small></span>)}</div>
        <p className="nu__muted">{logged} of 7 days logged</p>
      </section>
    </div>
    <button className="nu__insight" onClick={() => navigate(`/coach/chat?q=${encodeURIComponent("Review my nutrition this week and suggest improvements.")}`)}>
      <span className="nu__spark" aria-hidden="true">✦</span><span><strong>FITGPT AI Recommendation</strong><small>{rec}</small></span><i>›</i>
    </button>
    <div className="nu__h2row"><h2 className="nu__h2">Key insights</h2><span>vs. last week</span></div>
    <div className="nu__tiles nu__tiles--3">
      <span><b className={aK >= pK ? "up" : "down"}>{diff(aK, pK, "kcal")}</b><small>Avg. calories</small></span>
      <span><b className={aP >= pP ? "up" : "down"}>{diff(aP, pP, "g")}</b><small>Protein</small></span>
      <span><b>{logged}/7</b><small>Days logged</small></span>
    </div>
    <h2 className="nu__h2">Actions for this week</h2>
    <div className="wk__card nu__checks">
      {actions.map((a, i) => <button key={a} className={done[i] ? "on" : ""} onClick={() => toggle(i)} aria-pressed={!!done[i]}><span>{a}</span><i>{done[i] ? "✓" : ""}</i></button>)}
    </div>
  </>);
}

// ---------- 38 Log meal by photo · 54 Camera permission ----------
const PRIMER = "fitgpt-camera-primer";
export function CameraScreen() {
  const cam = useRef(null); const lib = useRef(null);
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [limit, setLimit] = useState("");
  const [primer, setPrimer] = useState(false);
  const takePhoto = () => { if (localStorage.getItem(PRIMER)) cam.current?.click(); else setPrimer(true); };
  async function pick(e) {
    const f = e.target.files?.[0]; e.target.value = "";
    if (!f) return;
    setErr("");
    try { setPhoto(await compressImage(f)); } catch (x) { setErr(x.message); }
  }
  async function analyse() {
    setBusy(true); setErr("");
    try {
      const r = await analyzeMeal(photo);
      if (!r.items.length) { setErr("We couldn't spot food in this photo. Try again with the whole plate in view, or search manually."); setBusy(false); return; }
      writeDraft(newDraft({ source: "photo", items: r.items, demo: r.demo }));
      navigate("/nutrition/meal", { replace: true });
    } catch (x) {
      if (x.code === "limit_reached") setLimit(x.message); else setErr(x.message);
      setBusy(false);
    }
  }
  return (
    <main className="fg-screen nu">
      <Header onBack={() => goBack("/nutrition")} />
      <h1 className="fg-h1">Log meal by photo</h1>
      <p className="nu__sub">Keep the whole plate inside the frame</p>
      <button className="nu__viewfinder" onClick={takePhoto} aria-label="Take a photo of your meal">
        {photo ? <img src={photo} alt="Your meal" /> : <span><b aria-hidden="true">📷</b>Tap to take a photo</span>}
        <i className="tl" /><i className="tr" /><i className="bl" /><i className="br" />
      </button>
      <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={pick} />
      <input ref={lib} type="file" accept="image/*" hidden onChange={pick} />
      {err && <p className="fg-error">{err}</p>}
      <div className="nu__actions nu__actions--stack">
        {photo ? <button className="fg-btn fg-btn--primary" onClick={analyse} disabled={busy}>{busy ? "Reading your meal…" : "Estimate calories"}</button>
          : <button className="fg-btn fg-btn--primary" onClick={takePhoto}>Take photo</button>}
        {photo ? <button className="fg-btn fg-btn--outline" onClick={takePhoto} disabled={busy}>Retake</button>
          : <button className="fg-btn fg-btn--outline" onClick={() => lib.current?.click()}>Choose from gallery</button>}
        <button className="wk__textbtn" onClick={() => startManual()}>Search manually instead</button>
      </div>
      {primer && (
        <div className="sheet__scrim" onClick={() => setPrimer(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <i className="sheet__grab" /><span className="sheet__icon" aria-hidden="true">📷</span><h2>Allow camera access</h2>
            <p>FITGPT uses your camera only when you take a meal photo. Photos are sent to estimate calories and are not saved.</p>
            <button className="fg-btn fg-btn--primary" onClick={() => { localStorage.setItem(PRIMER, "1"); setPrimer(false); cam.current?.click(); }}>Continue</button>
            <button className="fg-btn fg-btn--glass" onClick={() => { setPrimer(false); lib.current?.click(); }}>Choose from gallery instead</button>
          </div>
        </div>
      )}
      {limit && (
        <div className="sheet__scrim" onClick={() => setLimit("")}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <i className="sheet__grab" /><span className="sheet__icon" aria-hidden="true">⚡</span><h2>Daily photo limit reached</h2><p>{limit}</p>
            <button className="fg-btn fg-btn--primary" onClick={() => startManual()}>Search manually</button>
            <button className="fg-btn fg-btn--glass" onClick={() => setLimit("")}>OK</button>
          </div>
        </div>
      )}
    </main>
  );
}

// ---------- 39 Check your meal · 85 Meal details ----------
export function MealDraftScreen() {
  const [d, setD] = useState(readDraft);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [confirm, setConfirm] = useState(false);
  if (!d) return <main className="fg-screen nu"><Header onBack={() => navigate("/nutrition")} /><p className="fg-sub">Nothing to show. Start from the nutrition dashboard.</p></main>;
  const edit = d.id != null;
  const t = sumItems(d.items);
  const set = (fn) => setD((o) => { const n = structuredClone(o); fn(n); writeDraft(n); return n; });
  const addFood = () => { writeDraft({ ...d, returnTo: "meal" }); navigate("/nutrition/search"); };
  async function save() {
    if (!d.items.length) { setErr("Add at least one food."); return; }
    setBusy(true); setErr("");
    const body = { day: d.day, meal: d.meal, source: d.source, items: d.items.map(({ name, portion, qty, kcal, protein_g, carbs_g, fat_g }) => ({ name, portion, qty, kcal, protein_g, carbs_g, fat_g })) };
    try {
      if (edit) { await updateMeal(d.id, body); clearDraft(); navigate(`/nutrition?tab=today${d.day !== iso() ? `&day=${d.day}` : ""}`, { replace: true }); }
      else { await logMeal(body); clearDraft(); navigate(`/nutrition/saved?meal=${d.meal}&kcal=${Math.round(t.kcal)}&day=${d.day}`, { replace: true }); }
    } catch (x) { setErr(x.message); setBusy(false); }
  }
  async function remove() {
    setBusy(true);
    try { await deleteMeal(d.id); clearDraft(); navigate("/nutrition", { replace: true }); } catch (x) { setErr(x.message); setBusy(false); setConfirm(false); }
  }
  return (
    <main className="fg-screen nu">
      <Header onBack={() => { clearDraft(); goBack("/nutrition"); }} />
      <h1 className="fg-h1">{edit ? MEAL_LABEL[d.meal] : "Check your meal"}</h1>
      <p className="nu__sub">{edit ? `${d.day === iso() ? "Today" : fromIso(d.day).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · logged by ${d.source}` : d.source === "photo" ? (d.demo ? "Sample estimate — photo analysis runs in demo mode on this server." : "AI estimate. Please check the portions.") : "Review before saving."}</p>
      <Tiles t={t} />
      <h2 className="wk__label">ITEMS</h2>
      <div className="nu__items">
        {d.items.map((it, i) => (
          <button key={i} className="nu__item" onClick={() => navigate(`/nutrition/portion/${i}`)}>
            <span><strong>{it.name}</strong><small>{portionText(it)}</small></span><b>{n0(it.kcal * it.qty)} kcal</b><i>›</i>
          </button>
        ))}
        {!d.items.length && <p className="wk__empty-line">No foods yet.</p>}
      </div>
      <button className="fg-btn fg-btn--outline wk__add" onClick={addFood}>+ Add food</button>
      <div className="nu__mealpick"><span>Meal</span>{MEALS.map((m) => <button key={m} className={d.meal === m ? "on" : ""} onClick={() => set((n) => { n.meal = m; })}>{MEAL_LABEL[m]}</button>)}</div>
      {err && <p className="fg-error">{err}</p>}
      <div className="nu__actions nu__actions--stack">
        <button className="fg-btn fg-btn--primary" onClick={save} disabled={busy || !d.items.length}>{busy ? "Saving…" : edit ? "Save changes" : "Looks right — save meal"}</button>
        {edit && <button className="fg-btn fg-btn--danger" onClick={() => setConfirm(true)} disabled={busy}>Delete meal</button>}
      </div>
      {confirm && (
        <div className="sheet__scrim" onClick={() => setConfirm(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <i className="sheet__grab" /><h2>Delete this meal?</h2><p>{MEAL_LABEL[d.meal]} · {n0(t.kcal)} kcal will be removed from your log.</p>
            <button className="fg-btn fg-btn--danger" onClick={remove} disabled={busy}>Delete meal</button>
            <button className="fg-btn fg-btn--glass" onClick={() => setConfirm(false)}>Cancel</button>
          </div>
        </div>
      )}
    </main>
  );
}

// ---------- 40 Edit portion ----------
const STEPS = [0.5, 1, 1.5, 2];
export function PortionScreen({ index }) {
  const d = readDraft();
  const it = d?.items?.[index];
  const [qty, setQty] = useState(it?.qty || 1);
  if (!it) return <main className="fg-screen nu"><Header onBack={() => goBack("/nutrition/meal")} /><p className="fg-sub">This item isn't available.</p></main>;
  const done = (fn) => { const n = structuredClone(d); fn(n); writeDraft(n); goBack("/nutrition/meal"); };
  const t = { kcal: it.kcal * qty, protein_g: it.protein_g * qty, carbs_g: it.carbs_g * qty, fat_g: it.fat_g * qty };
  const step = (by) => setQty((q) => Math.min(20, Math.max(0.25, Math.round((q + by) * 4) / 4)));
  return (
    <main className="fg-screen nu">
      <Header onBack={() => goBack("/nutrition/meal")} />
      <h1 className="fg-h1">Edit portion</h1>
      <p className="nu__sub">{it.name} · 1 portion = {it.portion}</p>
      <div className="nu__stepper">
        <button onClick={() => step(-0.25)} aria-label="Less"><b>−</b><small>Less</small></button>
        <span><b>{qtyLabel(qty)}</b><small>{qty === 1 ? it.portion : "portions"}</small></span>
        <button onClick={() => step(0.25)} aria-label="More"><b>+</b><small>More</small></button>
      </div>
      <div className="wk__chips">{STEPS.map((s) => <button key={s} className={qty === s ? "on" : ""} onClick={() => setQty(s)}>{qtyLabel(s)}×</button>)}</div>
      <Tiles t={t} />
      <div className="nu__actions nu__actions--stack">
        <button className="fg-btn fg-btn--primary" onClick={() => done((n) => { n.items[index].qty = qty; })}>Save portion</button>
        <button className="fg-btn fg-btn--danger" onClick={() => done((n) => { n.items.splice(index, 1); })}>Remove item</button>
      </div>
    </main>
  );
}

// ---------- 41 Food search ----------
const CATS = [["Recent", ""], ["South Indian", "south indian"], ["North Indian", "north indian"], ["Protein", "protein"], ["Snacks", "snack"], ["Fruit", "fruit"]];
export function FoodSearchScreen() {
  const d = readDraft() || newDraft();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("Recent");
  const [list, setList] = useState(null);
  const [recent, setRecent] = useState([]);
  const [added, setAdded] = useState("");
  useEffect(() => { getRecentFoods().then(setRecent).catch(() => setRecent([])); }, []);
  useEffect(() => {
    const term = q.trim() || (cat === "Recent" ? "" : CATS.find((c) => c[0] === cat)[1]);
    if (!term && cat === "Recent") { setList(null); return undefined; }
    const id = setTimeout(() => searchFoods(term).then(setList).catch(() => setList([])), 200);
    return () => clearTimeout(id);
  }, [q, cat]);
  const shown = list ?? recent;
  function add(f) {
    const n = readDraft() || newDraft();
    n.items.push({ name: f.name, portion: f.portion, qty: f.qty || 1, kcal: f.kcal, protein_g: f.protein_g, carbs_g: f.carbs_g, fat_g: f.fat_g });
    const back = n.returnTo === "meal";
    delete n.returnTo;
    writeDraft(n);
    setAdded(f.name);
    if (back) window.history.back(); else navigate("/nutrition/meal", { replace: true });
  }
  return (
    <main className="fg-screen nu">
      <Header onBack={() => goBack("/nutrition")} />
      <h1 className="fg-h1">Add food</h1>
      <p className="nu__sub">Adding to {MEAL_LABEL[d.meal]}{d.day === iso() ? " · today" : ""}</p>
      <label className="wk__search"><span aria-hidden="true">⌕</span><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search idli, chicken curry, banana…" aria-label="Search foods" autoFocus /></label>
      <div className="wk__chips">{CATS.map(([c]) => <button key={c} className={cat === c && !q ? "on" : ""} onClick={() => { setCat(c); setQ(""); }}>{c}</button>)}</div>
      <div className="nu__items">
        {shown.map((f, i) => (
          <button key={`${f.name}-${f.custom_id || i}`} className="nu__item" onClick={() => add(f)} aria-label={`Add ${f.name}`}>
            <span><strong>{f.name}{f.custom_id ? <em className="nu__mine">My food</em> : null}</strong><small>{f.portion} · {n0(f.kcal)} kcal · P {Math.round(f.protein_g)} g</small></span><b className="nu__add">+</b>
          </button>
        ))}
        {list && !list.length && <p className="wk__empty-line">No match for “{q}”.</p>}
        {!list && !recent.length && <p className="wk__empty-line">Foods you log will show up here. Search or pick a category to start.</p>}
      </div>
      <button className="fg-btn fg-btn--outline wk__add" onClick={() => navigate(`/nutrition/custom${q ? `?name=${encodeURIComponent(q)}` : ""}`)}>Can't find it? Add your own food</button>
      {added && <p className="nu__toast" role="status">Added {added}</p>}
    </main>
  );
}

// ---------- 88 Add your own food ----------
export function CustomFoodScreen({ name = "" }) {
  const d = readDraft() || newDraft();
  const [f, setF] = useState({ name, portion: "1 serving", kcal: "", protein_g: "", carbs_g: "", fat_g: "" });
  const [keep, setKeep] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const num = (v) => (v === "" ? 0 : Number(v));
  async function submit(e) {
    e.preventDefault();
    const food = { name: f.name.trim(), portion: f.portion.trim() || "1 serving", kcal: num(f.kcal), protein_g: num(f.protein_g), carbs_g: num(f.carbs_g), fat_g: num(f.fat_g) };
    if (!food.name) { setErr("Give the food a name."); return; }
    if (!(food.kcal > 0) || food.kcal > 3000) { setErr("Calories should be between 1 and 3000."); return; }
    if ([food.protein_g, food.carbs_g, food.fat_g].some((v) => Number.isNaN(v) || v < 0 || v > 500)) { setErr("Macros should be between 0 and 500 g."); return; }
    setBusy(true); setErr("");
    try {
      if (keep) await addCustomFood(food);
      const n = readDraft() || newDraft();
      n.items.push({ ...food, qty: 1 });
      delete n.returnTo;
      writeDraft(n);
      navigate("/nutrition/meal", { replace: true });
    } catch (x) { setErr(x.message); setBusy(false); }
  }
  const field = (k, label, props = {}) => (
    <label className="nu__field"><small>{label}</small><input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...props} /></label>
  );
  return (
    <main className="fg-screen nu">
      <Header onBack={() => goBack("/nutrition/search")} />
      <h1 className="fg-h1">Add your own food</h1>
      <p className="nu__sub">Adding to {MEAL_LABEL[d.meal]}{d.day === iso() ? " · today" : ""}</p>
      <form onSubmit={submit} className="nu__form">
        {field("name", "Food name", { maxLength: 80, placeholder: "Homemade paneer wrap" })}
        {field("portion", "Portion", { maxLength: 40, placeholder: "1 wrap" })}
        <div className="nu__grid2">{field("kcal", "Calories (kcal)", { inputMode: "decimal", placeholder: "430" })}{field("protein_g", "Protein (g)", { inputMode: "decimal", placeholder: "24" })}</div>
        <div className="nu__grid2">{field("carbs_g", "Carbs (g)", { inputMode: "decimal", placeholder: "38" })}{field("fat_g", "Fats (g)", { inputMode: "decimal", placeholder: "19" })}</div>
        <div className="wk__card"><div className="wk__toggle"><span><strong>Save to My foods</strong><small>Find it quickly next time</small></span>
          <button type="button" role="switch" aria-checked={keep} aria-label="Save to My foods" className={keep ? "on" : ""} onClick={() => setKeep(!keep)}><i /></button></div></div>
        {err && <p className="fg-error">{err}</p>}
        <button className="fg-btn fg-btn--primary wk__start" type="submit" disabled={busy}>{busy ? "Adding…" : `Add to ${MEAL_LABEL[d.meal]}`}</button>
      </form>
    </main>
  );
}

// ---------- 42 Meal saved ----------
export function MealSavedScreen({ meal = "lunch", kcal = 0, day }) {
  const [{ data }] = useDay(day || iso());
  return (
    <main className="fg-screen nu wk--center">
      <Header onBack={() => navigate("/nutrition", { replace: true })} />
      <div className="wk__achv">
        <span className="status__ring">✓</span>
        <h2>Meal saved</h2>
        <p>{MEAL_LABEL[meal] || "Meal"} · {n0(kcal)} kcal added to {day && day !== iso() ? fromIso(day).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "today"}</p>
        {data && <div className="nu__total"><strong>{day && day !== iso() ? "Day total" : "Today's total"}</strong><small>{n0(data.totals.kcal)} of {n0(data.targets.kcal)} kcal · {Math.round(data.totals.protein_g)} of {data.targets.protein_g} g protein</small>
          <i><em style={{ width: `${Math.min(100, pct(data.totals.kcal, data.targets.kcal))}%` }} /></i></div>}
      </div>
      <div className="status__actions">
        <button className="fg-btn fg-btn--primary" onClick={() => navigate("/nutrition", { replace: true })}>Back to nutrition</button>
        <button className="fg-btn fg-btn--outline" onClick={() => { writeDraft(newDraft()); navigate("/nutrition/search", { replace: true }); }}>Add another meal</button>
      </div>
    </main>
  );
}

// ---------- 86 Water ----------
export const WATER_REMINDERS = "fitgpt-water-reminders";
export function WaterScreen() {
  const day = iso();
  const [{ data, error }, reload] = useDay(day);
  const [custom, setCustom] = useState(false);
  const [amount, setAmount] = useState("300");
  const [busy, setBusy] = useState(false);
  const [remind, setRemind] = useState(() => localStorage.getItem(WATER_REMINDERS) !== "off");
  if (error) return <main className="fg-screen nu"><Header onBack={() => goBack("/nutrition")} /><p className="fg-error">{error}</p></main>;
  if (!data) return <Loading />;
  const goal = data.targets.water_ml; const have = data.water_ml; const left = Math.max(0, goal - have);
  const add = async (ml) => { setBusy(true); try { await logWater(day, ml); await reload(); } finally { setBusy(false); } };
  const remove = async (id) => { await deleteWater(id).catch(() => {}); reload(); };
  return (
    <main className="fg-screen nu">
      <Header onBack={() => goBack("/nutrition")} />
      <h1 className="fg-h1">Water</h1>
      <p className="nu__sub">Goal {(goal / 1000).toFixed(1)} L a day · {data.targets.mode === "custom" ? "your target" : "based on your weight"}</p>
      <section className="nu__watercard">
        <div className="nu__ring nu__ring--water" style={{ "--p": Math.min(100, pct(have, goal)) }}><b>{(have / 1000).toFixed(1)} L</b><small>of {(goal / 1000).toFixed(1)} L</small></div>
        <p>{left ? `${Math.ceil(left / 250)} glasses to go · ${(left / 1000).toFixed(1)} L left` : "Goal reached — nice work! 💧"}</p>
      </section>
      <h2 className="wk__label">QUICK ADD</h2>
      <div className="wk__chips">{[250, 500, 750].map((ml) => <button key={ml} disabled={busy} onClick={() => add(ml)}>+ {ml} ml</button>)}<button onClick={() => setCustom(true)}>Custom</button></div>
      <h2 className="wk__label">TODAY</h2>
      <div className="wk__card">
        {data.water.map((w) => (
          <div key={w.id} className="nu__waterrow"><span aria-hidden="true">💧</span><span>{new Date(w.created_at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</span>
            <b>{w.ml} ml</b><button className="wk__x" onClick={() => remove(w.id)} aria-label={`Remove ${w.ml} ml`}>✕</button></div>
        ))}
        {!data.water.length && <p className="wk__empty-line nu__pad">No water logged yet today.</p>}
      </div>
      <div className="wk__card nu__gap"><div className="wk__toggle"><span><strong>Hydration reminders</strong><small>Shown in your notifications when you're behind</small></span>
        <button role="switch" aria-checked={remind} aria-label="Hydration reminders" className={remind ? "on" : ""} onClick={() => { const v = !remind; setRemind(v); localStorage.setItem(WATER_REMINDERS, v ? "on" : "off"); }}><i /></button></div></div>
      {custom && (
        <div className="sheet__scrim" onClick={() => setCustom(false)}>
          <form className="sheet" onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); const ml = Number(amount); if (ml >= 50 && ml <= 2000) { setCustom(false); add(Math.round(ml)); } }}>
            <i className="sheet__grab" /><h2>Add water</h2><p>Between 50 and 2000 ml.</p>
            <label className="nu__field"><small>Amount (ml)</small><input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="numeric" autoFocus /></label>
            <button className="fg-btn fg-btn--primary" type="submit" disabled={!(Number(amount) >= 50 && Number(amount) <= 2000)}>Add</button>
            <button className="fg-btn fg-btn--glass" type="button" onClick={() => setCustom(false)}>Cancel</button>
          </form>
        </div>
      )}
    </main>
  );
}

// ---------- 87 Nutrition targets ----------
export function TargetsScreen({ profile, onProfile }) {
  const [{ data }] = useDay(iso());
  const [mode, setMode] = useState(profile?.targets_mode || "auto");
  const [vals, setVals] = useState(null);
  const [diet, setDiet] = useState(profile?.diet || "nonveg");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (data && !vals) setVals({ kcal: data.targets.kcal, protein_g: data.targets.protein_g, carbs_g: data.targets.carbs_g, fat_g: data.targets.fat_g, water_ml: data.targets.water_ml });
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!data || !vals) return <Loading />;
  const custom = mode === "custom";
  const kcalFromMacros = vals.protein_g * 4 + vals.carbs_g * 4 + vals.fat_g * 9;
  const share = (gr, k) => (vals.kcal ? Math.round((gr * k / vals.kcal) * 100) : 0);
  async function save() {
    const v = Object.fromEntries(Object.entries(vals).map(([k, x]) => [k, Math.round(Number(x))]));
    if (custom && (v.kcal < 1000 || v.kcal > 6000)) { setErr("Calories should be between 1,000 and 6,000."); return; }
    if (custom && (v.protein_g < 20 || v.protein_g > 400 || v.carbs_g < 0 || v.carbs_g > 900 || v.fat_g < 15 || v.fat_g > 300)) { setErr("Check your macros: protein 20–400 g, carbs 0–900 g, fats 15–300 g."); return; }
    if (v.water_ml < 1000 || v.water_ml > 8000) { setErr("Water goal should be between 1,000 and 8,000 ml."); return; }
    setBusy(true); setErr("");
    const next = { ...profile, diet, targets_mode: mode, water_target_ml: v.water_ml === data.targets.water_ml && profile?.water_target_ml == null ? null : v.water_ml,
      ...(custom ? { kcal_target: v.kcal, protein_target: v.protein_g, carbs_target: v.carbs_g, fat_target: v.fat_g } : { kcal_target: null, protein_target: null, carbs_target: null, fat_target: null }) };
    try { const u = await saveProfile(next); onProfile?.(u.profile || next); goBack("/nutrition"); } catch (x) { setErr(x.message); setBusy(false); }
  }
  const box = (k, label, unit, extra) => (
    <label className={`nu__field${custom || k === "water_ml" ? "" : " ro"}`}><small>{label}</small>
      <span><input value={vals[k]} readOnly={!custom && k !== "water_ml"} inputMode="numeric" onChange={(e) => setVals({ ...vals, [k]: e.target.value.replace(/[^\d]/g, "") })} />{unit}{extra && <em>{extra}</em>}</span></label>
  );
  return (
    <main className="fg-screen nu">
      <Header onBack={() => goBack("/nutrition")} />
      <h1 className="fg-h1">Nutrition targets</h1>
      <p className="nu__sub">{profile ? `${{ lose: "Fat loss", gain: "Muscle gain", strength: "Strength", fitness: "Fitness", health: "Health", maintain: "Maintain" }[profile.goal] || "Goal"} · ${profile.weight_kg} kg · ${profile.activity.replace("_", " ")}` : ""}</p>
      {[["auto", "Automatic (recommended)", "Calculated from your goal, weight and activity"], ["custom", "Custom", "Set your own calories and macros"]].map(([k, l, s]) => (
        <button key={k} className={`nu__option${mode === k ? " on" : ""}`} onClick={() => { setMode(k); if (k === "auto") setVals((v) => ({ ...v, kcal: data.targets.mode === "auto" ? data.targets.kcal : v.kcal })); }} aria-pressed={mode === k}>
          <span><strong>{l}</strong><small>{s}</small></span><i />
        </button>
      ))}
      <h2 className="wk__label">DAILY TARGETS</h2>
      <div className="nu__grid2">{box("kcal", "Calories", "kcal")}{box("protein_g", "Protein", "g", `${share(vals.protein_g, 4)}%`)}</div>
      <div className="nu__grid2">{box("carbs_g", "Carbs", "g", `${share(vals.carbs_g, 4)}%`)}{box("fat_g", "Fats", "g", `${share(vals.fat_g, 9)}%`)}</div>
      {custom && Math.abs(kcalFromMacros - vals.kcal) > 100 && <p className="nu__note">Your macros add up to {n0(kcalFromMacros)} kcal, which differs from your calorie target.</p>}
      <div className="nu__grid2">{box("water_ml", "Water goal", "ml")}<div className="nu__diet"><small>Meal plan</small>
        <div>{[["veg", "Veg"], ["egg", "Egg"], ["nonveg", "Non-veg"]].map(([k, l]) => <button key={k} className={diet === k ? "on" : ""} onClick={() => setDiet(k)}>{l}</button>)}</div></div></div>
      <p className="nu__note nu__note--box">Targets are estimates for healthy adults. Talk to a doctor or dietitian if you're pregnant or have a medical condition.</p>
      {err && <p className="fg-error">{err}</p>}
      <button className="fg-btn fg-btn--primary wk__start" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save targets"}</button>
    </main>
  );
}

// ---------- 89 Planned meal ----------
export function PlannedMealScreen({ meal, day }) {
  const d = day || iso();
  const [plan, setPlan] = useState(null);
  const [idx, setIdx] = useState(() => readChoice(d)[meal] || 0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { getMealPlan(d).then(setPlan).catch((e) => setErr(e.message)); }, [d]);
  const m = useMemo(() => plan?.meals.find((x) => x.meal === meal), [plan, meal]);
  if (err) return <main className="fg-screen nu"><Header onBack={() => goBack("/nutrition?tab=plan")} /><p className="fg-error">{err}</p></main>;
  if (!m) return <Loading back="/nutrition?tab=plan" />;
  const o = m.options[idx % m.options.length];
  const swap = () => { const n = (idx + 1) % m.options.length; setIdx(n); try { localStorage.setItem(choiceKey(d), JSON.stringify({ ...readChoice(d), [meal]: n })); } catch { /* optional */ } };
  async function log() {
    setBusy(true); setErr("");
    try {
      await logMeal({ day: d, meal, source: "plan", items: o.items.map(({ name, portion, qty, kcal, protein_g, carbs_g, fat_g }) => ({ name, portion, qty, kcal, protein_g, carbs_g, fat_g })) });
      navigate(`/nutrition/saved?meal=${meal}&kcal=${Math.round(o.totals.kcal)}&day=${d}`, { replace: true });
    } catch (x) { setErr(x.message); setBusy(false); }
  }
  return (
    <main className="fg-screen nu">
      <Header onBack={() => goBack("/nutrition?tab=plan")} />
      <h1 className="fg-h1">{MEAL_LABEL[meal]}</h1>
      <p className="nu__sub">{m.time} · {d === iso() ? "today" : fromIso(d).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })} · option {idx % m.options.length + 1} of {m.options.length}</p>
      <div className="nu__hero"><img src={MEAL_IMG[meal]} alt="" /></div>
      <Tiles t={o.totals} />
      <h2 className="wk__label">WHAT TO EAT</h2>
      <div className="wk__card">
        {o.items.map((it) => <div key={it.name} className="nu__ingr"><span><strong>{it.name}</strong><small>{portionText(it)}</small></span><b>{n0(it.kcal * it.qty)} kcal</b></div>)}
      </div>
      {err && <p className="fg-error">{err}</p>}
      <div className="nu__actions nu__actions--stack">
        <button className="fg-btn fg-btn--primary" onClick={log} disabled={busy}>{busy ? "Logging…" : "Log this meal"}</button>
        <button className="fg-btn fg-btn--outline" onClick={swap}>Swap for another option</button>
        <button className="wk__textbtn" onClick={() => navigate(`/coach/chat?q=${encodeURIComponent(`How do I make ${o.items.map((i) => i.name).join(" with ")}? Keep it simple.`)}`)}>Ask the AI Coach how to make it</button>
      </div>
    </main>
  );
}
