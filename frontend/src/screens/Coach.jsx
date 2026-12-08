import { useEffect, useRef, useState } from "react";
import logo from "../assets/opt/logo-small.webp";
import { clearHistory, getHistory, getPlans, streamChat } from "../api.js";
import { markNewChat, readStarts, toSessions } from "../coach/sessions.js";
import { goBack, navigate } from "../ui/router.js";
import "./coach.css";

const PROMPTS = [
  { title: "Plan my week", sub: "Based on your goal", q: "Plan my training week based on my goal, days per week and equipment." },
  { title: "What should I eat?", sub: "Using my targets", q: "What should I eat today to hit my calorie and protein targets? Give simple Indian-friendly options." },
  { title: "Fix my form", sub: "Bench press, squat and more", q: "Give me the key form cues and common mistakes for the bench press and the squat." },
  { title: "I feel tired", sub: "Adjust today's workout", q: "I feel tired today. How should I adjust today's workout?" },
];

function Top({ title, sub, onBack }) {
  return (
    <>
      <header className="fg-header">
        <button className="fg-back" onClick={onBack} aria-label="Back">←</button>
        <img className="fg-logo" src={logo} alt="FITGPT" />
      </header>
      <div className="coach__titles">
        <h1 className="fg-h1">{title}</h1>
        {sub && <p className="fg-sub">{sub}</p>}
      </div>
    </>
  );
}

// 38 AI Coach home
export function CoachHome() {
  const [plan, setPlan] = useState(null);
  const [text, setText] = useState("");
  useEffect(() => { getPlans().then((p) => setPlan(p[0] || null)).catch(() => {}); }, []);
  const day = plan?.plan?.days?.[0];
  const start = (q) => navigate(`/coach/chat?q=${encodeURIComponent(q)}`);

  return (
    <main className="fg-screen coach">
      <Top title="AI Coach" sub="Ask about training, food or recovery" onBack={() => goBack("/")} />
      <div className="coach__list">
        <div className="coach__suggest">
          <strong>Today's suggestion</strong>
          <span>{day ? `${day.focus || day.day} is planned. Warm up for 5 minutes before your first set.` : "Ask me to plan your week — I'll use your goal, schedule and equipment."}</span>
        </div>
        {PROMPTS.map((p) => (
          <button key={p.title} className="coach__row" onClick={() => start(p.q)}>
            <span><strong>{p.title}</strong><small>{p.sub}</small></span><i>›</i>
          </button>
        ))}
        <button className="coach__row" onClick={() => navigate("/muscle-lab")}>
          <span><strong>Muscle Lab</strong><small>Explore muscles, key exercises and quick workouts</small></span><i>›</i>
        </button>
        <button className="coach__row coach__row--ghost" onClick={() => navigate("/coach/chat")}>
          <span><strong>Continue last chat</strong><small>Your saved conversation</small></span><i>›</i>
        </button>
        <button className="coach__row coach__row--ghost" onClick={() => navigate("/coach/history")}>
          <span><strong>Coach history</strong><small>Search and reopen past chats</small></span><i>›</i>
        </button>
      </div>
      <form className="coach__ask" onSubmit={(e) => { e.preventDefault(); if (text.trim()) start(text.trim()); }}>
        <label htmlFor="coach-ask">Message</label>
        <input id="coach-ask" placeholder="Ask FITGPT anything…" value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} enterKeyHint="send" />
      </form>
    </main>
  );
}

const CHIPS = ["Add a snack idea", "Plan dinner", "Make it shorter"];
const titleFrom = (msgs) => {
  const first = msgs.find((m) => m.role === "user")?.content || "";
  return first ? (first.length > 22 ? `${first.slice(0, 22).trim()}…` : first) : "New chat";
};

// 39 Ask a question + 40 AI answer (one conversation view)
export function CoachChat({ profile, initial, from = null, to = null, fresh = false }) {
  const [messages, setMessages] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [limit, setLimit] = useState(null);
  const abortRef = useRef(null);
  const endRef = useRef(null);
  const sentInitial = useRef(false);

  useEffect(() => {
    getHistory(300)
      .then((rows) => {
        let pick;
        if (fresh) { if (rows.length) markNewChat(rows[rows.length - 1].id); pick = []; }
        else if (from != null) pick = rows.filter((r) => r.id >= from && r.id <= (to ?? Infinity));
        else { const latest = toSessions(rows, readStarts())[0]; pick = latest ? rows.filter((r) => r.id >= latest.from) : []; }
        setMessages((prev) => (prev.length ? prev : pick.map(({ role, content }) => ({ role, content }))));
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages]);
  useEffect(() => {
    if (loaded && initial && !sentInitial.current) { sentInitial.current = true; navigate("/coach/chat", { replace: true }); send(initial); }
  }, [loaded, initial]); // eslint-disable-line react-hooks/exhaustive-deps

  async function send(text) {
    const content = text.trim();
    if (!content || busy) return;
    const history = [...messages, { role: "user", content }].filter((m) => m.content.trim() && !m.error).slice(-20);
    setMessages([...messages, { role: "user", content }, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);
    abortRef.current = new AbortController();
    try {
      await streamChat(history, profile, (t) => setMessages((prev) => {
        const next = [...prev]; const last = next[next.length - 1];
        if (!last || last.role !== "assistant") return [...next, { role: "assistant", content: t }];
        next[next.length - 1] = { ...last, content: last.content + t }; return next;
      }), abortRef.current.signal);
    } catch (err) {
      if (err.name === "AbortError") {
        setMessages((prev) => (prev[prev.length - 1]?.content ? prev : prev.slice(0, -1)));
      } else if (err.code === "limit_reached") {
        setMessages((prev) => prev.slice(0, -2));
        setInput(content);
        setLimit(err.message);
      } else {
        setMessages((prev) => [...prev.slice(0, -1), { role: "assistant", content: `Sorry — ${err.message}`, error: true }]);
      }
    } finally {
      setBusy(false);
    }
  }

  async function clear() {
    if (busy) return;
    await clearHistory().catch(() => {});
    setMessages([]);
  }

  const last = messages[messages.length - 1];
  return (
    <main className="fg-screen coach coach--chat">
      <Top title={titleFrom(messages)} onBack={() => goBack("/coach")} />
      <div className="coach__thread" aria-live="polite">
        {messages.length === 0 && loaded && (
          <div className="coach__msg coach__msg--ai"><small>FITGPT COACH</small>Hi! What do you want to work on today?</div>
        )}
        {messages.map((m, i) => m.role === "user"
          ? <div key={i} className="coach__msg coach__msg--me">{m.content}</div>
          : <div key={i} className={`coach__msg coach__msg--ai${m.error ? " coach__msg--err" : ""}`}><small>FITGPT COACH</small>{m.content || <span className="coach__typing"><i /><i /><i /></span>}</div>)}
        {!busy && (messages.length === 0 || last?.role === "assistant") && (
          <div className="coach__chips">{CHIPS.map((c) => <button key={c} onClick={() => send(c)}>{c}</button>)}</div>
        )}
        {messages.length > 1 && (
          <div className="coach__note"><strong>Note</strong><span>General fitness guidance, not medical advice.</span>
            <button className="fg-link" onClick={clear}>Clear chat</button></div>
        )}
        <div ref={endRef} />
      </div>

      <form className="coach__composer" onSubmit={(e) => { e.preventDefault(); send(input); }}>
        <input placeholder="Ask FITGPT anything…" value={input} onChange={(e) => setInput(e.target.value)} maxLength={2000} aria-label="Message" enterKeyHint="send" />
        {busy
          ? <button type="button" className="coach__send" onClick={() => abortRef.current?.abort()} aria-label="Stop">■</button>
          : <button type="submit" className="coach__send" disabled={!input.trim()} aria-label="Send">↑</button>}
      </form>

      {limit && (
        <div className="coach__scrim" role="dialog" aria-modal="true" aria-label="Daily limit reached" onClick={() => setLimit(null)}>
          <div className="coach__sheet" onClick={(e) => e.stopPropagation()}>
            <i className="coach__grab" />
            <span className="coach__bolt">⚡</span>
            <h2>Daily limit reached</h2>
            <p>{limit}</p>
            <button className="fg-btn fg-btn--primary" onClick={() => setLimit(null)}>OK</button>
          </div>
        </div>
      )}
    </main>
  );
}
