import { Component, useEffect, useState } from "react";
import logo from "../assets/opt/logo-small.webp";
import { navigate } from "../ui/router.js";
import "./misc.css";

// Shared layout for 60 Empty home · 61 No internet · 62 Something went wrong
export function StatusScreen({ glyph, title, body, heading, primary, secondary, back = true, logoOnly = false }) {
  return (
    <main className="fg-screen status">
      <header className="fg-header">
        {back && !logoOnly && <button className="fg-back" onClick={() => window.history.back()} aria-label="Back">←</button>}
        <img className="fg-logo" src={logo} alt="FITGPT" />
      </header>
      {heading && <h1 className="status__heading">{heading}</h1>}
      <div className="status__center">
        <span className="status__ring" aria-hidden="true">{glyph}</span>
        <h2>{title}</h2>
        <p>{body}</p>
      </div>
      <div className="status__actions">
        {primary && <button className="fg-btn fg-btn--primary" onClick={primary.onClick}>{primary.label}</button>}
        {secondary && <button className="fg-btn fg-btn--outline" onClick={secondary.onClick}>{secondary.label}</button>}
      </div>
    </main>
  );
}

// 60 Empty home — shown on Home until the user has a plan or a logged weight
export const EmptyHome = () => (
  <StatusScreen logoOnly heading="Welcome to FITGPT" glyph="+" title="No activity yet"
    body="Create your first workout plan or log your weight to see your day here."
    primary={{ label: "Start first workout", onClick: () => navigate("/plan") }}
    secondary={{ label: "Log my weight", onClick: () => navigate("/progress") }} />
);

// 61 No internet — covers the app while the device is offline
export function OfflineGate({ children }) {
  const [online, setOnline] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener("online", on); window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);
  if (online) return children;
  return (
    <StatusScreen back={false} glyph="!" title="You are offline"
      body="FITGPT needs internet for the AI Coach, plans and syncing. Check your connection and try again."
      primary={{ label: "Try again", onClick: () => setOnline(navigator.onLine) }} />
  );
}

// 62 Something went wrong — catches unexpected crashes so users never see a blank screen
export class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error, info) { console.error("FITGPT crashed:", error, info?.componentStack); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <StatusScreen back={false} glyph="×" title="Something went wrong"
        body="We couldn't load this screen. Your data is safe."
        primary={{ label: "Retry", onClick: () => window.location.reload() }}
        secondary={{ label: "Go to Home", onClick: () => { window.location.hash = "/"; window.location.reload(); } }} />
    );
  }
}
