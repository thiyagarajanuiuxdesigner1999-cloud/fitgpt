import { useEffect } from "react";
import Icon from "../ui/icons.jsx";
import { navigate } from "../ui/router.js";
import "./misc.css";

const GOAL_LABEL = { lose: "Fat Loss Plan", gain: "Muscle Gain Plan", fitness: "Fitness Plan", strength: "Strength Plan", health: "Healthy Habits Plan", maintain: "Maintenance Plan" };
const ITEMS = [
  { icon: "home", label: "Home", to: "/" },
  { icon: "plan", label: "My Plan", to: "/plan" },
  { icon: "food", label: "Nutrition", to: "/nutrition" },
  { icon: "coach", label: "AI Coach", to: "/coach" },
  { icon: "plan", label: "Muscle Lab", to: "/muscle-lab" },
  { icon: "progress", label: "Progress", to: "/progress" },
  { icon: "settings", label: "Settings", to: "/settings" },
];

// Consecutive days (ending today or yesterday) with a logged weight
export function streakDays(weights) {
  const days = new Set(weights.map((w) => w.day));
  const d = new Date(); let n = 0;
  if (!days.has(d.toLocaleDateString("en-CA"))) d.setDate(d.getDate() - 1);
  while (days.has(d.toLocaleDateString("en-CA"))) { n += 1; d.setDate(d.getDate() - 1); }
  return n;
}

// 19 Side menu
export default function Menu({ open, onClose, user, profile, weights = [], active = "/", onLogout }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  const go = (to) => { onClose(); navigate(to); };
  const streak = streakDays(weights);
  const initial = (user?.name || "?").trim()[0]?.toUpperCase();

  return (
    <div className="menu__scrim" onClick={onClose}>
      <aside className="menu" role="dialog" aria-modal="true" aria-label="Menu" onClick={(e) => e.stopPropagation()}>
        <button className="menu__close" onClick={onClose} aria-label="Close menu"><Icon name="close" /></button>
        <div className="menu__user">
          <span className="menu__avatar">{initial}</span>
          <span><strong>{user?.name}</strong><small>{GOAL_LABEL[profile?.goal] || "Your plan"}</small></span>
        </div>
        {streak > 0 && <span className="menu__streak">🔥 {streak}-day streak</span>}
        <hr />
        <nav className="menu__list">
          {ITEMS.map((it) => (
            <button key={it.label} className={`menu__item${active === it.to ? " on" : ""}`} onClick={() => go(it.to)}>
              <Icon name={it.icon} /> {it.label}
            </button>
          ))}
        </nav>
        <hr />
        <button className="menu__item menu__item--out" onClick={() => { onClose(); onLogout(); }}><Icon name="logout" /> Log out</button>
        <p className="menu__ver">FITGPT · v1.0</p>
      </aside>
    </div>
  );
}
