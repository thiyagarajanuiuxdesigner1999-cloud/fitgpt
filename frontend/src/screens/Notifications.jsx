import { useEffect, useMemo, useState } from "react";
import { getMetrics, getPlans, getProgress } from "../api.js";
import Icon from "../ui/icons.jsx";
import { goBack, navigate } from "../ui/router.js";
import "./misc.css";

const READ_KEY = "fitgpt-notif-read";
const readIds = () => { try { return new Set(JSON.parse(localStorage.getItem(READ_KEY) || "[]")); } catch { return new Set(); } };

// Builds today's in-app updates from the user's real data (no fake history).
function buildFeed({ plan, metrics, weights, profile }) {
  const today = new Date().toLocaleDateString("en-CA");
  const items = [];
  const day = plan?.plan?.days?.[0];
  if (day) items.push({ id: `wod-${today}`, cat: "Workouts", icon: "dumbbell", title: `${day.focus || day.day} is on today`,
    body: `${day.exercises.slice(0, 3).map((e) => e.name).join(", ")} · ${profile?.session_minutes || 45} min`, to: "/plan", when: "Today" });
  else items.push({ id: "make-plan", cat: "Workouts", icon: "dumbbell", title: "Create your first plan",
    body: "The AI builds it from your goal, days and equipment", to: "/plan", when: "Today" });
  if (metrics) {
    items.push({ id: `water-${today}`, cat: "Nutrition", icon: "drop", tone: "blue", title: "Time to hydrate",
      body: `Your daily water goal is ${metrics.water_l} L`, to: "/progress", when: "Today" });
    items.push({ id: `protein-${today}`, cat: "Nutrition", icon: "flame", title: "Protein target",
      body: `Aim for ${metrics.protein_g} g of protein today`, to: "/coach/chat?q=" + encodeURIComponent("Give me easy high-protein meals for today."), when: "Today" });
  }
  if (!weights.some((w) => w.day === today)) items.push({ id: `weigh-${today}`, cat: "Progress", icon: "chart", tone: "purple", title: "Log today's weight",
    body: "Keep your progress chart up to date", to: "/progress", when: "Today" });
  if (weights.length >= 2) {
    const diff = Math.round((weights[weights.length - 1].weight_kg - weights[0].weight_kg) * 10) / 10;
    items.push({ id: `trend-${weights.length}`, cat: "Progress", icon: "trophy", tone: "green", title: "Your progress so far",
      body: `${diff > 0 ? "+" : ""}${diff} kg since you started`, to: "/progress", when: "Earlier" });
  }
  return items;
}

// 20 Notification centre
export default function Notifications({ profile }) {
  const [data, setData] = useState({ plan: null, metrics: null, weights: [] });
  const [filter, setFilter] = useState("All");
  const [read, setRead] = useState(readIds);
  useEffect(() => {
    Promise.allSettled([getPlans(), getMetrics(profile), getProgress()]).then(([p, m, w]) =>
      setData({ plan: p.value?.[0] || null, metrics: m.value || null, weights: w.value || [] }));
  }, [profile]);
  const feed = useMemo(() => buildFeed({ ...data, profile }), [data, profile]);
  const shown = feed.filter((f) => filter === "All" || f.cat === filter);
  const unread = feed.filter((f) => !read.has(f.id)).length;
  const save = (s) => { setRead(s); try { localStorage.setItem(READ_KEY, JSON.stringify([...s])); } catch { /* optional */ } };
  const open = (f) => { save(new Set([...read, f.id])); navigate(f.to); };

  return (
    <main className="fg-screen notif">
      <header className="fg-header"><button className="fg-back" onClick={() => goBack("/")} aria-label="Back">←</button></header>
      <h1 className="fg-h1">Notifications</h1>
      <div className="notif__sub">
        <span>{unread ? `${unread} new update${unread > 1 ? "s" : ""} today` : "You're all caught up"}</span>
        {unread > 0 && <button className="fg-link" onClick={() => save(new Set(feed.map((f) => f.id)))}>Mark all as read</button>}
      </div>
      <div className="notif__chips">
        {["All", "Workouts", "Nutrition", "Progress"].map((c) => (
          <button key={c} className={filter === c ? "on" : ""} onClick={() => setFilter(c)}>{c}</button>
        ))}
      </div>
      {["Today", "Earlier"].map((when) => {
        const list = shown.filter((f) => f.when === when);
        return list.length ? (
          <section key={when}>
            <h2 className="notif__group">{when.toUpperCase()}</h2>
            {list.map((f) => (
              <button key={f.id} className={`notif__item${read.has(f.id) ? "" : " new"}`} onClick={() => open(f)}>
                <span className={`notif__icon notif__icon--${f.tone || "orange"}`}><Icon name={f.icon} size={20} /></span>
                <span className="notif__text"><strong>{f.title}</strong><small>{f.body}</small></span>
                {!read.has(f.id) && <i className="notif__dot" />}
              </button>
            ))}
          </section>
        ) : null;
      })}
      <button className="notif__settings" onClick={() => navigate("/settings")}>Notification settings</button>
    </main>
  );
}
