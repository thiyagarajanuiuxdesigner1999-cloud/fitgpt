import { useEffect, useRef, useState } from "react";
import { clearHistory, getHistory, streamChat } from "../api.js";

const SUGGESTIONS = [
  "What should I eat before a workout?",
  "How do I start running as a beginner?",
  "Give me a 20-minute home workout",
];

export default function Chat({ profile }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const abortRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Load saved conversation from the database
  useEffect(() => {
    getHistory()
      .then((rows) => setMessages((prev) => (prev.length ? prev : rows.map(({ role, content }) => ({ role, content })))))
      .catch(() => {});
  }, []);

  async function clear() {
    if (loading) return;
    await clearHistory().catch(() => {});
    setMessages([]);
  }

  async function send(text) {
    const content = text.trim();
    if (!content || loading) return;
    const history = [...messages, { role: "user", content }]
      .filter((m) => m.content.trim())
      .slice(-20);
    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");
    setLoading(true);
    abortRef.current = new AbortController();

    try {
      await streamChat(history, profile, (token) => {
        setMessages((prev) => {
          const next = [...prev];
          const last = next[next.length - 1];
          next[next.length - 1] = { ...last, content: last.content + token };
          return next;
        });
      }, abortRef.current.signal);
    } catch (err) {
      if (err.name !== "AbortError") {
        setMessages((prev) => [...prev.slice(0, -1), { role: "assistant", content: `⚠️ ${err.message}` }]);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="card chat">
      <div className="messages">
        {messages.length === 0 && (
          <div className="empty">
            <p>Ask your AI coach anything about training, nutrition or recovery.</p>
            {SUGGESTIONS.map((s) => (
              <button key={s} className="chip" onClick={() => send(s)}>{s}</button>
            ))}
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role}`}>{m.content || "…"}</div>
        ))}
        <div ref={endRef} />
      </div>
      <form className="composer" onSubmit={(e) => { e.preventDefault(); send(input); }}>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask FitGPT…" maxLength={4000} />
        {loading
          ? <button type="button" onClick={() => abortRef.current?.abort()}>Stop</button>
          : <button type="submit" disabled={!input.trim()}>Send</button>}
      </form>
      {messages.length > 0 && <button className="link" type="button" onClick={clear}>Clear chat history</button>}
    </section>
  );
}
