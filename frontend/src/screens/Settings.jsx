import { useState } from "react";
import logo from "../assets/opt/logo-small.webp";
import Icon from "../ui/icons.jsx";
import { goBack, navigate } from "../ui/router.js";
import "./misc.css";

const loadUnits = () => { try { return { height: "cm", weight: "kg", ...JSON.parse(localStorage.getItem("fitgpt-units") || "{}") }; } catch { return { height: "cm", weight: "kg" }; } };

// 59 Log out confirmation (bottom sheet)
export function LogoutSheet({ onCancel, onConfirm }) {
  return (
    <div className="sheet__scrim" role="dialog" aria-modal="true" aria-label="Log out" onClick={onCancel}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <i className="sheet__grab" />
        <span className="sheet__icon sheet__icon--danger"><Icon name="logout" size={22} /></span>
        <h2>Log out of FITGPT?</h2>
        <p>Your plan, workouts and progress are saved to your account. You can sign back in anytime.</p>
        <button className="fg-btn fg-btn--danger" onClick={onConfirm}>Log out</button>
        <button className="fg-btn fg-btn--glass" onClick={onCancel}>Cancel</button>
        <p className="sheet__foot">Want to remove your data? <button className="sheet__del" onClick={() => { onCancel(); navigate("/profile/privacy"); }}>Delete account</button></p>
      </div>
    </div>
  );
}

// 58 Settings
export default function Settings({ onLogout }) {
  const [units, setUnits] = useState(loadUnits);
  const [unitsOpen, setUnitsOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const setU = (patch) => { const u = { ...units, ...patch }; setUnits(u); try { localStorage.setItem("fitgpt-units", JSON.stringify(u)); } catch { /* optional */ } };

  return (
    <main className="fg-screen settings">
      <header className="fg-header">
        <button className="fg-back" onClick={() => goBack("/profile")} aria-label="Back">←</button>
        <img className="fg-logo" src={logo} alt="FITGPT" />
      </header>
      <h1 className="fg-h1 settings__title">Settings</h1>
      <div className="settings__list">
        <button className="settings__row" onClick={() => setUnitsOpen(!unitsOpen)} aria-expanded={unitsOpen}>
          <span><strong>Units</strong><small>{units.weight}, {units.height}</small></span><i>{unitsOpen ? "⌄" : "›"}</i>
        </button>
        {unitsOpen && (
          <div className="settings__units">
            {[["weight", ["kg", "lb"]], ["height", ["cm", "ft"]]].map(([k, opts]) => (
              <div key={k}><span>{k === "weight" ? "Weight" : "Height"}</span>
                <span className="settings__seg">{opts.map((o) => <button key={o} className={units[k] === o ? "on" : ""} onClick={() => setU({ [k]: o })}>{o}</button>)}</span>
              </div>
            ))}
          </div>
        )}
        <div className="settings__row settings__row--static"><span><strong>Language</strong><small>English</small></span></div>
        <button className="settings__row" onClick={() => navigate("/profile/privacy")}><span><strong>Privacy and data</strong><small>Policy, terms, delete account</small></span><i>›</i></button>
        <button className="settings__row" onClick={() => navigate("/notifications")}><span><strong>Notifications</strong><small>Today's updates</small></span><i>›</i></button>
      </div>
      <button className="fg-btn fg-btn--danger settings__logout" onClick={() => setConfirm(true)}>Log out</button>
      {confirm && <LogoutSheet onCancel={() => setConfirm(false)} onConfirm={onLogout} />}
    </main>
  );
}
