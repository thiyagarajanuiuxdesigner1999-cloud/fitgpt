import { useState } from "react";
import logo from "../assets/opt/logo-small.webp";
import { deleteAccount, exportData } from "../api.js";
import { goBack, navigate } from "../ui/router.js";
import { Header } from "../workouts/Workouts.jsx";
import "./privacy.css";

// 63 Privacy and data
export function PrivacyScreen() {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [ai, setAi] = useState(false);

  async function download() {
    setBusy(true); setNote("");
    try {
      const blob = await exportData();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `fitgpt-data-${new Date().toLocaleDateString("en-CA")}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      setNote("Your data file is downloading.");
    } catch (e) { setNote(e.message || "Couldn't download your data."); }
    setBusy(false);
  }

  const rows = [
    ["Privacy Policy", "How we collect and use your data", () => navigate("/profile/privacy/policy")],
    ["Terms of Use", "Rules and medical disclaimer", () => navigate("/profile/privacy/policy?tab=terms")],
    ["Download my data", busy ? "Preparing your file…" : "Profile, plans, meals and history", download],
    ["AI data processing", "Coach messages are processed by OpenAI", () => setAi(true)],
  ];
  return (
    <main className="fg-screen wk pv">
      <Header onBack={() => goBack("/profile")} />
      <h1 className="fg-h1">Privacy and data</h1>
      <p className="pv__lead">You're in control of your data. FitGPT never sells your data or shows ads.</p>
      <div className="pv__list">
        {rows.map(([t, s, go]) => (
          <button key={t} className="pv__row" onClick={go} disabled={busy && t === "Download my data"}>
            <span><strong>{t}</strong><small>{s}</small></span><i aria-hidden="true">›</i>
          </button>
        ))}
      </div>
      {note && <p className="pv__note" role="status">{note}</p>}
      <button className="pv__danger" onClick={() => navigate("/profile/privacy/delete")}>Delete account</button>
      {ai && (
        <div className="sheet__scrim" onClick={() => setAi(false)}>
          <div className="sheet pv__sheet" role="dialog" aria-label="AI data processing" onClick={(e) => e.stopPropagation()}>
            <h2>AI data processing</h2>
            <p>When you chat with the coach, build a plan or scan a meal, FitGPT sends that request with your fitness profile to OpenAI to write the answer.</p>
            <p>OpenAI processes it for us only. Under its API terms it isn't used to train models. Meal photos are used once and not stored.</p>
            <p>Avoid sharing anything in the chat you don't want processed this way. You can clear your chat history from the Coach tab at any time.</p>
            <button className="fg-btn fg-btn--glass" onClick={() => setAi(false)}>Got it</button>
          </div>
        </div>
      )}
    </main>
  );
}

// 64 Delete account → 65 Account deleted
export function DeleteAccountScreen({ onDeleted }) {
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);

  async function remove(e) {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      await deleteAccount(pw);
      try {
        ["fitgpt-assessment", "fitgpt-pain", "fitgpt-reminders", "fitgpt-notif-read", "fitgpt-workout-settings"].forEach((k) => localStorage.removeItem(k));
        indexedDB?.deleteDatabase?.("fitgpt-photos");
      } catch { /* optional */ }
      setDone(true);
    } catch (x) { setErr(x.message); setBusy(false); }
  }

  if (done) {
    return (
      <main className="fg-screen pv pv--done pv--full">
        <img className="pv__logo" src={logo} alt="FITGPT" />
        <div className="pv__donebody">
          <span className="pv__tick" aria-hidden="true">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#ff7800" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          </span>
          <h1>Account deleted</h1>
          <p>Your account and all your data have been permanently removed. We're sorry to see you go — you're always welcome back.</p>
        </div>
        <button className="fg-btn fg-btn--primary" onClick={onDeleted}>Back to start</button>
      </main>
    );
  }

  return (
    <main className="fg-screen wk pv pv--full">
      <Header onBack={() => goBack("/profile/privacy")} />
      <h1 className="fg-h1">Delete account</h1>
      <form className="pv__form" onSubmit={remove}>
        <div className="pv__warn" role="note">
          <strong>This can't be undone</strong>
          <p>Your account, profile, chat history, workout plans, meals and progress will be permanently deleted.</p>
        </div>
        <p className="pv__hint">Enter your password to confirm.</p>
        <label className="pv__field">
          <small>Password</small>
          <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" />
        </label>
        {err && <p className="fg-error" role="alert">{err}</p>}
        <div className="pv__actions">
          <button className="pv__danger" type="submit" disabled={busy || !pw}>{busy ? "Deleting…" : "Delete permanently"}</button>
          <button className="pv__cancel" type="button" onClick={() => goBack("/profile/privacy")} disabled={busy}>Cancel</button>
        </div>
      </form>
    </main>
  );
}

const POLICY = [
  ["1. Data we collect", "Name, email, fitness profile, coach messages, plans, meals and progress you log."],
  ["2. How the AI coach uses it", "Your message and profile are sent to OpenAI to generate answers. It is not used to train models."],
  ["3. Sharing", "Only with our hosting and AI providers, to run FitGPT. No ads, no selling."],
  ["4. Deleting your data", "Profile → Privacy and data → Delete account removes everything immediately."],
  ["5. On your phone only", "Progress photos never leave your phone. Meal photos are used once to estimate the meal and aren't stored."],
];
const TERMS = [
  ["Not medical advice", "FitGPT gives general fitness and nutrition information. Talk to a doctor before starting a new programme, especially if you're pregnant, injured or have a condition. Stop if you feel pain or dizziness."],
  ["1. Using FitGPT", "You must be 16 or older. Keep your password safe and give accurate details so your targets make sense."],
  ["2. AI-generated content", "Coach replies and plans are generated automatically and can be wrong. Use your judgement and train within your limits."],
  ["3. Acceptable use", "No attempts to break security, overload the service or access other people's data."],
  ["4. Your content", "Your messages, plans and progress belong to you. You can delete them at any time."],
  ["5. Liability", "FitGPT is provided as is; we're not liable for injury or loss from following its suggestions."],
];

// 66 Privacy Policy / Terms
export function PolicyScreen({ tab: initial = "privacy" }) {
  const [tab, setTab] = useState(initial === "terms" ? "terms" : "privacy");
  const items = tab === "terms" ? TERMS : POLICY;
  return (
    <main className="fg-screen wk pv pv--full">
      <Header onBack={() => goBack("/profile/privacy")} />
      <h1 className="fg-h1">{tab === "terms" ? "Terms of Use" : "Privacy Policy"}</h1>
      <div className="pv__tabs" role="tablist">
        {[["privacy", "Privacy"], ["terms", "Terms"]].map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>
      <p className="pv__date">Last updated 8 December 2026</p>
      <article className="pv__doc">
        {items.map(([h, p]) => (<section key={h}><h2>{h}</h2><p>{p}</p></section>))}
      </article>
      <a className="pv__full" href={`${import.meta.env.VITE_API_URL || ""}/${tab === "terms" ? "terms" : "privacy"}.html`} target="_blank" rel="noreferrer">Read the full {tab === "terms" ? "terms" : "policy"} ↗</a>
    </main>
  );
}
