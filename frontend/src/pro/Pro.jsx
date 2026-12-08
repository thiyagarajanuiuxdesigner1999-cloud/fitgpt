import { useEffect, useState } from "react";
import bg from "../assets/opt/pro-bg.webp";
import logo from "../assets/opt/logo-small.webp";
import { getBillingStatus } from "../api.js";
import { goBack, navigate } from "../ui/router.js";
import { Header } from "../workouts/Workouts.jsx";
import "./pro.css";

export const PLANS = {
  yearly: { id: "fitgpt_pro_yearly", title: "Yearly", price: "₹1,999", sub: "₹167/month · Save 44% · 7-day free trial", per: "year" },
  monthly: { id: "fitgpt_pro_monthly", title: "Monthly", price: "₹299", sub: "Billed every month", per: "month" },
};
const COMPARE = [
  ["AI Coach messages", "5 / day", "Unlimited"],
  ["Workout plans", "1 / week", "Unlimited"],
  ["Meal photo scans", "2 / day", "Unlimited"],
  ["Progress history", "30 days", "All time"],
  ["Nutrition insights", "Basic", "Full"],
  ["Muscle Lab deep dives", "Basic", "Full"],
];
const MANAGE_URL = "https://play.google.com/store/account/subscriptions";

// The web app can't take payments; store billing arrives with the Android/iOS apps.
const isNativeApp = () => Boolean(window.Capacitor?.isNativePlatform?.());

export function useBilling() {
  const [state, setState] = useState(null);
  const load = () => getBillingStatus().then(setState).catch(() => setState({ plan: "free", status: "none" }));
  useEffect(() => { load(); }, []);
  return [state, load];
}

// 75 FitGPT Pro (paywall)
export function ProScreen() {
  const [plan, setPlan] = useState("yearly");
  const [soon, setSoon] = useState(false);
  const [billing] = useBilling();
  useEffect(() => { if (billing?.plan === "pro") navigate("/profile/subscription", { replace: true }); }, [billing]);
  const p = PLANS[plan];
  return (
    <main className="fg-screen pro">
      <img className="pro__bg" src={bg} alt="" />
      <header className="pro__top">
        <button className="pro__close" onClick={() => goBack("/profile")} aria-label="Close">✕</button>
        <img src={logo} alt="FITGPT" />
        <span />
      </header>
      <span className="pro__badge">FITGPT PRO</span>
      <h1 className="pro__h1">Unlock your full potential</h1>
      <p className="pro__lead">Everything in FitGPT, with no daily limits.</p>
      <table className="pro__table">
        <thead><tr><th><span className="sr-only">Feature</span></th><th>Free</th><th>Pro</th></tr></thead>
        <tbody>{COMPARE.map(([f, a, b]) => <tr key={f}><td>{f}</td><td>{a}</td><td>{b}</td></tr>)}</tbody>
      </table>
      <div className="pro__plans" role="radiogroup" aria-label="Plan">
        {Object.entries(PLANS).map(([k, v]) => (
          <button key={k} role="radio" aria-checked={plan === k} className={`pro__plan${plan === k ? " on" : ""}`} onClick={() => setPlan(k)}>
            <span><strong>{v.title} · {v.price}</strong><small>{v.sub}</small></span><i aria-hidden="true" />
          </button>
        ))}
      </div>
      <div className="pro__buy">
        <button className="fg-btn fg-btn--primary" onClick={() => setSoon(true)}>{plan === "yearly" ? "Start 7-day free trial" : "Subscribe for ₹299/month"}</button>
        <p className="pro__fine">{plan === "yearly" ? "Free for 7 days, then ₹1,999/year." : "₹299 every month."} Renews automatically unless cancelled at least 24 hours before the period ends. Manage or cancel in Google Play.</p>
        <p className="pro__links">
          <button onClick={() => navigate("/profile/subscription")}>Restore purchases</button> · <button onClick={() => navigate("/profile/privacy/policy?tab=terms")}>Terms</button> · <button onClick={() => navigate("/profile/privacy/policy")}>Privacy</button>
        </p>
      </div>
      {soon && (
        <div className="sheet__scrim" onClick={() => setSoon(false)}>
          <div className="sheet" role="dialog" aria-label="Pro is coming soon" onClick={(e) => e.stopPropagation()}>
            <i className="sheet__grab" />
            <span className="sheet__icon" aria-hidden="true">★</span>
            <h2>Pro is coming soon</h2>
            <p>{isNativeApp()
              ? "Subscriptions aren't open yet. You won't be charged."
              : `FitGPT Pro (${p.title.toLowerCase()}, ${p.price}/${p.per}) will be sold through Google Play and the App Store when the FitGPT app launches. You won't be charged here.`}</p>
            <button className="fg-btn fg-btn--glass" onClick={() => setSoon(false)}>OK</button>
          </div>
        </div>
      )}
    </main>
  );
}

// 76 Limit reached (bottom sheet shown by coach chat, meal scan and plan builder)
const KIND = { chat: ["coach messages", "Coach messages today"], meal_scan: ["meal photo scans", "Meal scans today"], plan: ["workout plans", "Workout plans this week"] };
export function LimitSheet({ error, onClose, children }) {
  const d = error?.detail || {};
  const [noun, label] = KIND[d.kind] || ["uses", "Used"];
  const lim = d.limit || 0;
  const resets = d.period === "week" ? "on Monday" : "at midnight";
  return (
    <div className="sheet__scrim" role="dialog" aria-modal="true" aria-label="Limit reached" onClick={onClose}>
      <div className="sheet pro__limit" onClick={(e) => e.stopPropagation()}>
        <i className="sheet__grab" />
        <span className="pro__bolt" aria-hidden="true">⚡</span>
        <h2>{d.period === "week" ? "Weekly" : "Daily"} limit reached</h2>
        <p>{lim ? `You've used all ${lim} free ${noun} ${d.period === "week" ? "this week" : "today"}. Your limit resets ${resets}, or go Pro for unlimited ${d.kind === "chat" ? "coaching" : noun}.` : error?.message}</p>
        {lim > 0 && (
          <div className="pro__meter">
            <span><small>{label}</small><b>{lim} / {lim}</b></span>
            <i><em style={{ width: "100%" }} /></i>
          </div>
        )}
        <button className="fg-btn fg-btn--primary" onClick={() => { onClose(); navigate("/pro"); }}>Upgrade to Pro</button>
        {children}
        <button className="pro__later" onClick={onClose}>Maybe later</button>
      </div>
    </div>
  );
}

const PERKS = ["Unlimited AI Coach", "Unlimited workout plans", "Unlimited meal photo scans", "All-time progress history", "Full nutrition insights and Muscle Lab"];
const fmtDate = (iso) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

// 77 Welcome to Pro (opened after a store purchase)
export function WelcomeProScreen() {
  const [billing] = useBilling();
  const trial = billing?.status === "trial" || billing?.status === "active";
  return (
    <main className="fg-screen pro pro--welcome">
      <img className="pro__logo" src={logo} alt="FITGPT" />
      <div className="pro__wbody">
        <span className="pro__orb">PRO</span>
        <h1>Welcome to FitGPT Pro</h1>
        <p>{billing?.plan === "pro"
          ? (trial && billing.expires_at ? `You're Pro until ${fmtDate(billing.expires_at)}. Everything is unlocked.` : "Everything is unlocked.")
          : "Your purchase is being confirmed. This usually takes a few seconds."}</p>
        <ul className="pro__perks">{PERKS.map((t) => <li key={t}><i aria-hidden="true">✓</i>{t}</li>)}</ul>
      </div>
      <button className="fg-btn fg-btn--primary" onClick={() => navigate("/", { replace: true })}>Start training</button>
    </main>
  );
}

// 78 Subscription
export function SubscriptionScreen() {
  const [billing, reload] = useBilling();
  const [checking, setChecking] = useState(false);
  const pro = billing?.plan === "pro";
  const product = billing?.product_id?.includes("month") ? "Monthly" : "Yearly";
  const restore = async () => { setChecking(true); await reload(); setChecking(false); };
  const usage = billing?.usage ? Object.entries(billing.usage) : [];
  return (
    <main className="fg-screen wk pro--sub">
      <Header onBack={() => goBack("/profile")} />
      <h1 className="fg-h1">Subscription</h1>
      {!billing ? <p className="fg-sub">Loading…</p> : pro ? (
        <div className="pro__card">
          <span className="pro__pill">{billing.status === "cancelled" ? "CANCELLED" : "ACTIVE"}</span>
          <strong>FitGPT Pro · {product}</strong>
          <small>{billing.expires_at ? `${billing.status === "cancelled" ? "Ends" : "Renews"} ${fmtDate(billing.expires_at)}` : "Active"}</small>
        </div>
      ) : (
        <div className="pro__card pro__card--free">
          <span className="pro__pill pro__pill--free">FREE PLAN</span>
          <strong>FitGPT Free</strong>
          {usage.map(([k, u]) => (
            <div key={k} className="pro__meter">
              <span><small>{KIND[k]?.[1] || k}</small><b>{u.used} / {u.limit}</b></span>
              <i><em style={{ width: `${Math.min(100, (u.used / u.limit) * 100)}%` }} /></i>
            </div>
          ))}
          <button className="fg-btn fg-btn--primary" onClick={() => navigate("/pro")}>See FitGPT Pro</button>
        </div>
      )}
      <div className="pro__rows">
        <a className="pro__row" href={MANAGE_URL} target="_blank" rel="noreferrer"><span><strong>Manage in Google Play</strong><small>Change plan or cancel</small></span><i>›</i></a>
        <button className="pro__row" onClick={restore} disabled={checking}><span><strong>Restore purchases</strong><small>{checking ? "Checking…" : "Already subscribed on another device?"}</small></span><i>›</i></button>
        <a className="pro__row" href={MANAGE_URL} target="_blank" rel="noreferrer"><span><strong>Billing history</strong><small>Receipts from Google Play</small></span><i>›</i></a>
      </div>
      <p className="pro__note">Payments are handled securely by Google Play or the App Store. FitGPT never sees your card details.</p>
    </main>
  );
}
