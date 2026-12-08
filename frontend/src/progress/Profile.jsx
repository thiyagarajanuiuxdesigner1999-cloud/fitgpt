import { useEffect, useState } from "react";
import { changePassword, deleteAccount, getMeasurements, saveProfile, updateMe } from "../api.js";
import { goBack, navigate } from "../ui/router.js";
import { Header } from "../workouts/Workouts.jsx";
import { useActivity } from "./Progress.jsx";
import { fitScore, measurementDeltas, workoutStreak } from "./stats.js";
import "../workouts/workouts.css";
import "../nutrition/nutrition.css";
import "./progress.css";

const LEGAL_BASE = import.meta.env.VITE_API_URL || "";
export const GOALS = [
  { id: "lose", title: "Lose Fat", sub: "Reduce body fat" },
  { id: "gain", title: "Build Muscle", sub: "Lean muscle and strength" },
  { id: "strength", title: "Gain Strength", sub: "Power and lifting" },
  { id: "fitness", title: "Improve Fitness", sub: "Endurance and health" },
  { id: "health", title: "General Health", sub: "Healthy habits and wellness" },
];
const goalTitle = (g) => GOALS.find((x) => x.id === g)?.title || "Stay in shape";

// ---------- 55 Profile ----------
export function ProfileScreen({ user, profile }) {
  const a = useActivity();
  const [bf, setBf] = useState(null);
  useEffect(() => { getMeasurements().then((m) => setBf(measurementDeltas(m).current.body_fat_pct ?? null)).catch(() => {}); }, []);
  const score = a ? fitScore({ ...a, daysPerWeek: profile?.days_per_week || 3 }) : null;
  const streak = a ? workoutStreak(a.workouts) : 0;
  const rows = [
    ["Edit profile", "Name, age, height and password", "/profile/edit"],
    ["Edit goal", `${goalTitle(profile?.goal)} · ${profile?.days_per_week || 3} days a week`, "/profile/goal"],
    ["Achievements", "Badges and your FitGPT score", "/profile/achievements"],
    ["Notifications", "Today's updates and reminders", "/notifications"],
    ["Settings", "Units, workout settings, log out", "/settings"],
    ["Privacy and data", "Policy, terms, delete account", "/profile/privacy"],
    ["Report pain or injury", "Get safer swaps from your AI coach", "/coach/chat?q=" + encodeURIComponent("I have pain or an injury. Which exercises should I avoid or swap?")],
  ];
  return (
    <main className="fg-screen wk pg">
      <Header onBack={() => goBack("/")} />
      <h1 className="fg-h1">Profile</h1>
      <button className="pg__me" onClick={() => navigate("/profile/edit")}>
        <span className="pg__avatar" aria-hidden="true">{(user?.name || "?").trim()[0]?.toUpperCase()}</span>
        <span><strong>{user?.name}</strong><small>Goal: {goalTitle(profile?.goal)}{streak > 1 ? ` · ${streak}-day streak 🔥` : ""}</small></span>
      </button>
      <div className="pg__tiles">
        <button onClick={() => navigate("/progress/weight")}><b>{profile?.weight_kg ? `${Number(profile.weight_kg).toFixed(1)} kg` : "–"}</b><small>Weight</small></button>
        <button onClick={() => navigate("/progress/body")}><b>{bf != null ? `${bf}%` : "–"}</b><small>Body fat</small></button>
        <button onClick={() => navigate("/profile/achievements")}><b>{score ?? "…"}</b><small>Score</small></button>
      </div>
      <div className="pg__list">
        {rows.map(([t, s, to]) => (
          <button key={t} className="wk__row pg__row" onClick={() => navigate(to)}><span><strong>{t}</strong><small>{s}</small></span><i>›</i></button>
        ))}
      </div>
      <p className="pg__foot">FitGPT gives general fitness guidance, not medical advice.</p>
    </main>
  );
}

// ---------- 56 Edit goal ----------
export function EditGoalScreen({ profile, onProfile }) {
  const [goal, setGoal] = useState(profile?.goal || "fitness");
  const [days, setDays] = useState(profile?.days_per_week || 3);
  const [target, setTarget] = useState(profile?.target_weight_kg ? String(profile.target_weight_kg) : "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [saved, setSaved] = useState(false);
  const t = target.trim() === "" ? null : Number(target.replace(",", "."));
  const targetOk = t == null || (t >= 30 && t <= 300);
  const planChanged = goal !== profile?.goal || days !== (profile?.days_per_week || 3);
  async function save() {
    setBusy(true); setErr("");
    const next = { ...profile, goal, days_per_week: days, target_weight_kg: t };
    try { const u = await saveProfile(next); onProfile(u.profile || next); if (planChanged) setSaved(true); else goBack("/profile"); }
    catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  return (
    <main className="fg-screen wk pg">
      <Header onBack={() => goBack("/profile")} />
      <h1 className="fg-h1">Edit goal</h1>
      <p className="wk__sub">Your plan and nutrition targets follow your goal</p>
      <div className="pg__list" role="radiogroup" aria-label="Goal">
        {GOALS.map((g) => (
          <button key={g.id} role="radio" aria-checked={goal === g.id} className={`wk__row pg__row pg__pick${goal === g.id ? " on" : ""}`} onClick={() => setGoal(g.id)}>
            <span><strong>{g.title}</strong><small>{g.sub}</small></span>{goal === g.id && <i>✓</i>}
          </button>
        ))}
      </div>
      <h2 className="wk__label">WORKOUT DAYS PER WEEK</h2>
      <div className="wk__weekdays pg__days">
        {[1, 2, 3, 4, 5, 6, 7].map((n) => <button key={n} className={days === n ? "on" : ""} onClick={() => setDays(n)} aria-label={`${n} days`}>{n}</button>)}
      </div>
      <label className="nu__field pg__gap"><small>Target weight (kg, optional)</small>
        <input inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} placeholder={profile?.weight_kg ? `Now ${profile.weight_kg} kg` : ""} /></label>
      {!targetOk && <p className="fg-error">Enter a target between 30 and 300 kg.</p>}
      {err && <p className="fg-error">{err}</p>}
      <button className="fg-btn fg-btn--primary pg__cta" disabled={busy || !targetOk} onClick={save}>{busy ? "Saving…" : "Save goal"}</button>
      {saved && (
        <div className="sheet__scrim">
          <div className="sheet" role="dialog" aria-modal="true" aria-label="Goal saved">
            <span className="sheet__icon">✓</span><h2>Goal saved</h2>
            <p>Rebuild your workout plan now so it matches your new goal and {days} training days?</p>
            <button className="fg-btn fg-btn--primary" onClick={() => navigate("/plan?rebuild=1", { replace: true })}>Rebuild my plan</button>
            <button className="fg-btn fg-btn--glass" onClick={() => goBack("/profile")}>Later</button>
          </div>
        </div>
      )}
    </main>
  );
}

// ---------- 68 Edit profile ----------
export function EditProfileScreen({ user, profile, onUser, onProfile }) {
  const [f, setF] = useState({ name: user?.name || "", age: String(profile?.age ?? ""), sex: profile?.sex || "male", height: String(profile?.height_cm ?? ""), weight: String(profile?.weight_kg ?? "") });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const num = (s) => Number(String(s).replace(",", "."));
  const errors = [
    !f.name.trim() && "Enter your name",
    !(num(f.age) >= 16 && num(f.age) <= 100) && "Age must be 16–100",
    !(num(f.height) >= 100 && num(f.height) <= 250) && "Height must be 100–250 cm",
    !(num(f.weight) >= 30 && num(f.weight) <= 300) && "Weight must be 30–300 kg",
  ].filter(Boolean);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function save(e) {
    e.preventDefault(); if (errors.length) return;
    setBusy(true); setErr("");
    try {
      if (f.name.trim() !== user.name) onUser(await updateMe(f.name.trim()));
      const next = { ...profile, age: Math.round(num(f.age)), sex: f.sex, height_cm: num(f.height), weight_kg: num(f.weight) };
      const u = await saveProfile(next); onProfile(u.profile || next);
      goBack("/profile");
    } catch (x) { setErr(x.message); setBusy(false); }
  }
  return (
    <main className="fg-screen wk pg">
      <Header onBack={() => goBack("/profile")} />
      <h1 className="fg-h1">Edit profile</h1>
      <form className="pg__formcol" onSubmit={save}>
        <div className="pg__me pg__me--plain"><span className="pg__avatar" aria-hidden="true">{(f.name || "?").trim()[0]?.toUpperCase()}</span></div>
        <label className="nu__field"><small>Full name</small><input value={f.name} onChange={set("name")} autoComplete="name" maxLength={100} /></label>
        <label className="nu__field ro"><small>Email</small><input value={user?.email || ""} readOnly aria-readonly="true" /></label>
        <div className="pg__form">
          <label className="nu__field"><small>Age</small><input inputMode="numeric" value={f.age} onChange={set("age")} /></label>
          <label className="nu__field"><small>Sex</small>
            <select value={f.sex} onChange={set("sex")} className="pg__select"><option value="male">Male</option><option value="female">Female</option></select></label>
          <label className="nu__field"><small>Height (cm)</small><input inputMode="decimal" value={f.height} onChange={set("height")} /></label>
          <label className="nu__field"><small>Weight (kg)</small><input inputMode="decimal" value={f.weight} onChange={set("weight")} /></label>
        </div>
        <button type="button" className="wk__row pg__row" onClick={() => navigate("/profile/password")}><span><strong>Change password</strong></span><i>›</i></button>
        {errors.length > 0 && <p className="fg-error">{errors[0]}</p>}
        {err && <p className="fg-error">{err}</p>}
        <button className="fg-btn fg-btn--primary pg__cta" type="submit" disabled={busy || errors.length > 0}>{busy ? "Saving…" : "Save changes"}</button>
      </form>
    </main>
  );
}

// ---------- 73 Change password ----------
export function ChangePasswordScreen() {
  const [cur, setCur] = useState(""); const [next, setNext] = useState(""); const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(""); const [done, setDone] = useState(false);
  const problem = next && next.length < 8 ? "Use at least 8 characters." : again && again !== next ? "The new passwords don't match." : "";
  async function save(e) {
    e.preventDefault(); if (problem || !cur || !next || next !== again) return;
    setBusy(true); setErr("");
    try { await changePassword(cur, next); setDone(true); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  return (
    <main className="fg-screen wk pg">
      <Header onBack={() => goBack("/profile/edit")} />
      <h1 className="fg-h1">Change password</h1>
      <form className="pg__formcol pg__gap" onSubmit={save}>
        <label className="nu__field"><small>Current password</small><input type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" /></label>
        <label className="nu__field"><small>New password</small><input type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" /></label>
        <label className="nu__field"><small>Confirm new password</small><input type="password" value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" /></label>
        <p className="wk__note">Use at least 8 characters. You'll stay signed in on this device.</p>
        {(problem || err) && <p className="fg-error">{problem || err}</p>}
        <button className="fg-btn fg-btn--primary pg__cta" type="submit" disabled={busy || !cur || !next || next !== again || Boolean(problem)}>{busy ? "Updating…" : "Update password"}</button>
      </form>
      {done && (
        <div className="sheet__scrim">
          <div className="sheet" role="dialog" aria-modal="true" aria-label="Password updated">
            <span className="sheet__icon">✓</span><h2>Password updated</h2><p>Use your new password next time you log in.</p>
            <button className="fg-btn fg-btn--primary" onClick={() => goBack("/profile")}>Done</button>
          </div>
        </div>
      )}
    </main>
  );
}

// ---------- Privacy and data (delete account, required by the stores) ----------
export function PrivacyScreen({ onDeleted }) {
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState(""); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  async function remove(e) {
    e.preventDefault(); setBusy(true); setErr("");
    try { await deleteAccount(pw); onDeleted(); } catch (x) { setErr(x.message); setBusy(false); }
  }
  return (
    <main className="fg-screen wk pg">
      <Header onBack={() => goBack("/profile")} />
      <h1 className="fg-h1">Privacy and data</h1>
      <p className="wk__sub">What FitGPT keeps and how to remove it</p>
      <div className="pg__list">
        <a className="wk__row pg__row" href={`${LEGAL_BASE}/privacy.html`} target="_blank" rel="noreferrer"><span><strong>Privacy Policy</strong><small>How your data is used</small></span><i>↗</i></a>
        <a className="wk__row pg__row" href={`${LEGAL_BASE}/terms.html`} target="_blank" rel="noreferrer"><span><strong>Terms of Use</strong><small>The rules for using FitGPT</small></span><i>↗</i></a>
      </div>
      <div className="wk__card pg__gap pg__privacy">
        <p><b>Saved to your account:</b> profile, plans, workouts, meals, water, weigh-ins, measurements and coach chats.</p>
        <p><b>Kept only on this phone:</b> progress photos. Meal photos are used once to estimate the meal and aren't stored.</p>
      </div>
      <button className="fg-btn fg-btn--danger pg__cta" onClick={() => setOpen(true)}>Delete my account</button>
      {open && (
        <div className="sheet__scrim" onClick={() => !busy && setOpen(false)}>
          <form className="sheet" onSubmit={remove} onClick={(e) => e.stopPropagation()} aria-label="Delete account">
            <span className="sheet__icon sheet__icon--danger">!</span><h2>Delete account?</h2>
            <p>This permanently deletes your account and all its data. It can't be undone. Progress photos on this phone stay until you remove the app.</p>
            <label className="nu__field"><small>Password</small><input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" autoFocus /></label>
            {err && <p className="fg-error">{err}</p>}
            <button className="fg-btn fg-btn--danger" type="submit" disabled={busy || !pw}>{busy ? "Deleting…" : "Delete permanently"}</button>
            <button className="fg-btn fg-btn--glass" type="button" onClick={() => setOpen(false)} disabled={busy}>Cancel</button>
          </form>
        </div>
      )}
    </main>
  );
}
