import { useState } from "react";
import athlete from "../assets/opt/login-athlete.webp";
import logo from "../assets/opt/logo-small.webp";
import { login } from "../api.js";
import { FEATURES } from "../ui/features.js";
import { goBack, navigate } from "../ui/router.js";
import "./auth.css";

// 07 Login
export default function Login({ onAuth }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      onAuth(await login(email, password));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <main className="fg-screen auth auth--login">
      <img className="auth__athlete auth__athlete--dim" src={athlete} alt="" />
      <header className="fg-header">
        <button className="fg-back" onClick={() => goBack("/intro")} aria-label="Back">←</button>
        <img className="fg-logo" src={logo} alt="FITGPT" />
      </header>

      <form className="fg-content auth__form auth__form--login" onSubmit={submit}>
        <div className="auth__spacer" />
        <div>
          <h1 className="fg-h1">Welcome back</h1>
          <p className="fg-sub">Sign in to continue your plan</p>
        </div>
        <div className="fg-field fg-field--stacked">
          <label htmlFor="li-email">Email address</label>
          <input id="li-email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </div>
        <div className="fg-field fg-field--stacked">
          <label htmlFor="li-pass">Password</label>
          <input id="li-pass" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
        </div>
        {FEATURES.passwordReset && (
          <button type="button" className="fg-link auth__forgot" onClick={() => navigate("/forgot")}>Forgot password?</button>
        )}
        {error && <p className="fg-error" role="alert">{error}</p>}
        <button className="fg-btn fg-btn--primary auth__submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        {FEATURES.phoneLogin && (
          <button type="button" className="fg-btn fg-btn--outline" onClick={() => navigate("/phone")}>Continue with phone number</button>
        )}
        <button type="button" className="auth__newcard" onClick={() => navigate("/signup")}>
          <strong>New to FITGPT?</strong>
          <span>Create your account</span>
        </button>
      </form>
    </main>
  );
}
