import { useEffect, useMemo, useState } from "react";
import { getHistory, sendFeedback } from "../api.js";
import { groupSessions, readStarts, searchSessions, toSessions } from "../coach/sessions.js";
import { goBack, navigate } from "../ui/router.js";
import { Header } from "../workouts/Workouts.jsx";
import "./more.css";

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v)); } catch { /* optional */ } };

function Choice({ on, title, sub, onClick }) {
  return (
    <button className={`mo__choice${on ? " on" : ""}`} role="radio" aria-checked={on} onClick={onClick}>
      <span><strong>{title}</strong>{sub && <small>{sub}</small>}</span>
      <i aria-hidden="true" />
    </button>
  );
}

// 69 Units
const UNIT_GROUPS = [
  ["weight", "WEIGHT", [["kg", "Kilograms (kg)"], ["lb", "Pounds (lb)"]]],
  ["height", "HEIGHT", [["cm", "Centimetres (cm)"], ["ft", "Feet and inches"]]],
  ["distance", "DISTANCE", [["km", "Kilometres (km)"], ["mi", "Miles (mi)"]]],
];
export function UnitsScreen() {
  const [u, setU] = useState(() => ({ weight: "kg", height: "cm", distance: "km", ...read("fitgpt-units", {}) }));
  const pick = (k, v) => { const next = { ...u, [k]: v }; setU(next); write("fitgpt-units", next); };
  return (
    <main className="fg-screen wk mo">
      <Header onBack={() => goBack("/settings")} />
      <h1 className="fg-h1">Units</h1>
      {UNIT_GROUPS.map(([k, label, opts]) => (
        <section key={k} role="radiogroup" aria-label={label}>
          <p className="mo__label">{label}</p>
          <div className="mo__list">{opts.map(([v, t]) => <Choice key={v} on={u[k] === v} title={t} onClick={() => pick(k, v)} />)}</div>
        </section>
      ))}
    </main>
  );
}

// 70 Language
export const LANGUAGES = ["English", "Hindi", "Tamil", "Telugu", "Kannada", "Malayalam", "Spanish"];
export const currentLanguage = () => { try { return localStorage.getItem("fitgpt-language") || "English"; } catch { return "English"; } };
export function LanguageScreen() {
  const [lang, setLang] = useState(currentLanguage);
  return (
    <main className="fg-screen wk mo">
      <Header onBack={() => goBack("/settings")} />
      <h1 className="fg-h1">Language</h1>
      <p className="mo__lead">The coach answers in your chosen language.</p>
      <div className="mo__list" role="radiogroup" aria-label="Coach language">
        {LANGUAGES.map((l) => (
          <Choice key={l} on={lang === l} title={l} sub={l === "English" ? "Default" : null} onClick={() => { setLang(l); write("fitgpt-language", l); }} />
        ))}
      </div>
    </main>
  );
}

// 71 Connected devices
const DEVICES = [
  ["Apple Health", "iPhone · steps, workouts, weight", "the FitGPT iPhone app"],
  ["Health Connect", "Android · steps, workouts, weight", "the FitGPT Android app"],
  ["Garmin", "Watches and scales", "the FitGPT phone app"],
  ["Fitbit", "Trackers and Aria scales", "the FitGPT phone app"],
  ["Strava", "Runs and rides", "the FitGPT phone app"],
];
export function DevicesScreen() {
  const [open, setOpen] = useState(null);
  return (
    <main className="fg-screen wk mo">
      <Header onBack={() => goBack("/settings")} />
      <h1 className="fg-h1">Connected devices</h1>
      <p className="mo__lead">Sync steps, workouts and weight automatically. FitGPT only reads what you allow, and you can disconnect any time.</p>
      <div className="mo__list">
        {DEVICES.map(([name, sub, where]) => (
          <button key={name} className="mo__row" onClick={() => setOpen({ name, where })}>
            <span><strong>{name}</strong><small>{sub}</small></span><b>Connect</b>
          </button>
        ))}
      </div>
      {open && (
        <div className="sheet__scrim" onClick={() => setOpen(null)}>
          <div className="sheet mo__sheet" role="dialog" aria-label={`Connect ${open.name}`} onClick={(e) => e.stopPropagation()}>
            <i className="sheet__grab" />
            <h2>Connect {open.name}</h2>
            <p>Syncing with {open.name} needs {open.where}, which is coming soon. Until then, log workouts, weight and meals here and they'll stay in your account.</p>
            <button className="fg-btn fg-btn--glass" onClick={() => setOpen(null)}>OK</button>
          </div>
        </div>
      )}
    </main>
  );
}

// 72 Help and support
const FAQ = [
  ["How does the AI coach work?", "The coach reads your goal, body stats and training days from your profile, then answers with that in mind. It can plan workouts and meals, adjust for pain, and explain exercises. It's general guidance, not medical advice."],
  ["How are my calories calculated?", "FitGPT estimates your daily burn with the Mifflin-St Jeor formula and your activity level, then adds or removes calories for your goal. Protein is set from your body weight. You'll see the numbers on Home and Nutrition."],
  ["Can I train without a gym?", "Yes. Choose Home and Bodyweight (or the kit you have) in your workout preferences, or rebuild your plan from Profile → Edit goal. Exercises are swapped for ones you can do at home."],
  ["How do I delete my data?", "Go to Profile → Privacy and data → Delete account and confirm with your password. Everything is removed immediately. You can download a copy first from the same screen."],
  ["Can I change the coach's language?", "Yes: Settings → Language. The coach replies in Hindi, Tamil, Telugu, Kannada, Malayalam or Spanish; exercise names stay in English."],
  ["Why can't I see my progress photos on another phone?", "Progress photos are kept only on the phone you took them on, for privacy. They aren't uploaded to your account."],
];
export function HelpScreen() {
  const [q, setQ] = useState("");
  const [openQ, setOpenQ] = useState(null);
  const [form, setForm] = useState(null); // "support" | "problem"
  const list = FAQ.filter(([a, b]) => !q.trim() || `${a} ${b}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <main className="fg-screen wk mo">
      <Header onBack={() => goBack("/settings")} />
      <h1 className="fg-h1">Help and support</h1>
      <label className="mo__search">
        <small>Search help</small>
        <input type="search" placeholder="How can we help?" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <p className="mo__label">POPULAR QUESTIONS</p>
      <div className="mo__list">
        {list.map(([a, b]) => {
          const on = openQ === a;
          return (
            <div key={a} className={`mo__faq${on ? " on" : ""}`}>
              <button aria-expanded={on} onClick={() => setOpenQ(on ? null : a)}><strong>{a}</strong><i aria-hidden="true">{on ? "−" : "+"}</i></button>
              {on && <p>{b}</p>}
            </div>
          );
        })}
        {!list.length && <p className="mo__empty">No answers match. Send us a message below.</p>}
      </div>
      <p className="mo__label">CONTACT US</p>
      <div className="mo__list">
        <button className="mo__row" onClick={() => setForm("support")}><span><strong>Message support</strong><small>Ask a question; we'll reply by email</small></span><i>›</i></button>
        <button className="mo__row" onClick={() => setForm("problem")}><span><strong>Report a problem</strong><small>Tell us what went wrong</small></span><i>›</i></button>
      </div>
      {form && <FeedbackSheet kind={form} onClose={() => setForm(null)} />}
    </main>
  );
}

function FeedbackSheet({ kind, onClose }) {
  const [text, setText] = useState("");
  const [state, setState] = useState("idle"); // idle | sending | sent
  const [err, setErr] = useState("");
  async function submit(e) {
    e.preventDefault(); setState("sending"); setErr("");
    try { await sendFeedback(kind, text.trim(), window.location.hash.slice(1)); setState("sent"); }
    catch (x) { setErr(x.message); setState("idle"); }
  }
  return (
    <div className="sheet__scrim" onClick={() => state !== "sending" && onClose()}>
      <form className="sheet mo__sheet" onSubmit={submit} onClick={(e) => e.stopPropagation()} aria-label={kind === "problem" ? "Report a problem" : "Message support"}>
        <i className="sheet__grab" />
        {state === "sent" ? (<>
          <h2>Thanks — message sent</h2>
          <p>We'll reply to the email on your account.</p>
          <button type="button" className="fg-btn fg-btn--glass" onClick={onClose}>Done</button>
        </>) : (<>
          <h2>{kind === "problem" ? "Report a problem" : "Message support"}</h2>
          <p>{kind === "problem" ? "What happened, and what were you doing just before? Please don't include passwords." : "Ask anything about FitGPT. We'll reply to the email on your account."}</p>
          <textarea className="mo__text" rows={5} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} placeholder={kind === "problem" ? "e.g. The rest timer stopped on set 3" : "Your question"} autoFocus />
          {err && <p className="fg-error" role="alert">{err}</p>}
          <button className="fg-btn fg-btn--primary" type="submit" disabled={state === "sending" || text.trim().length < 5}>{state === "sending" ? "Sending…" : "Send"}</button>
          <button className="fg-btn fg-btn--glass" type="button" onClick={onClose}>Cancel</button>
        </>)}
      </form>
    </div>
  );
}

// 74 Coach history
export function CoachHistory() {
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState("");
  useEffect(() => { getHistory(500).then(setRows).catch(() => setRows([])); }, []);
  const sessions = useMemo(() => (rows ? toSessions(rows, readStarts()) : []), [rows]);
  const groups = groupSessions(searchSessions(sessions, rows || [], q));
  return (
    <main className="fg-screen wk mo">
      <Header onBack={() => goBack("/coach")} />
      <h1 className="fg-h1">Coach history</h1>
      <label className="mo__search">
        <small>Search</small>
        <input type="search" placeholder="Search your chats" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      {rows === null && <p className="mo__empty">Loading…</p>}
      {rows && !sessions.length && <p className="mo__empty">No chats yet. Ask the coach anything to get started.</p>}
      {rows && sessions.length > 0 && !groups.length && <p className="mo__empty">No chats match “{q}”.</p>}
      {groups.map(([label, list]) => (
        <section key={label}>
          <p className="mo__label">{label}</p>
          <div className="mo__list">
            {list.map((s) => (
              <button key={s.from} className="mo__row mo__chat" onClick={() => navigate(`/coach/chat?from=${s.from}&to=${s.to}`)}>
                <span><strong>{s.title}</strong><small>{s.preview}</small></span><b>{s.label}</b>
              </button>
            ))}
          </div>
        </section>
      ))}
      <button className="fg-btn fg-btn--primary mo__cta" onClick={() => navigate("/coach/chat?new=1")}>New chat</button>
    </main>
  );
}

// 57 Notification settings (reminders kept on this device)
const REMINDERS = [
  ["workouts", "Workout reminder", (r) => fmtTime(r.workoutTime)],
  ["meals", "Meal logging", () => "1:00 PM and 8:30 PM"],
  ["water", "Water reminder", () => "Every 2 hours"],
  ["weekly", "Weekly report", () => "Sunday evening"],
  ["quiet", "Quiet hours", () => "10 PM – 6 AM"],
];
const REM_DEFAULT = { workouts: true, meals: true, water: false, weekly: true, quiet: true, workoutTime: "07:00" };
function fmtTime(t = "07:00") {
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}
export function ReminderSettingsScreen() {
  const [r, setR] = useState(() => ({ ...REM_DEFAULT, ...read("fitgpt-reminders", {}) }));
  const [note, setNote] = useState("");
  const flip = (k) => { setR({ ...r, [k]: !r[k] }); setNote(""); };
  async function save() {
    write("fitgpt-reminders", r);
    let msg = "Saved.";
    if (["workouts", "meals", "water", "weekly"].some((k) => r[k]) && "Notification" in window) {
      try {
        const p = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
        if (p === "denied") msg = "Saved. Notifications are blocked in your browser settings, so reminders can't show yet.";
      } catch { /* unsupported */ }
    }
    setNote(msg);
  }
  return (
    <main className="fg-screen wk mo">
      <Header onBack={() => goBack("/settings")} />
      <h1 className="fg-h1">Notifications</h1>
      <p className="mo__lead mo__lead--tight">Choose your reminders</p>
      <div className="mo__list">
        {REMINDERS.map(([k, title, sub]) => (
          <div key={k} className="mo__row mo__rem">
            <span><strong>{title}</strong>
              {k === "workouts" && r.workouts
                ? <input className="mo__time" type="time" value={r.workoutTime} onChange={(e) => setR({ ...r, workoutTime: e.target.value || "07:00" })} aria-label="Workout reminder time" />
                : <small>{sub(r)}</small>}
            </span>
            <button role="switch" aria-checked={r[k]} aria-label={title} className={`mo__toggle${r[k] ? " on" : ""}`} onClick={() => flip(k)}>{r[k] ? "On" : "Off"}</button>
          </div>
        ))}
      </div>
      {note && <p className="mo__empty" role="status">{note}</p>}
      <button className="fg-btn fg-btn--primary mo__cta" onClick={save}>Save</button>
    </main>
  );
}
