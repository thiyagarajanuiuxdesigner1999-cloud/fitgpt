import { useState } from "react";
import athlete from "../assets/opt/login-athlete.webp";
import logo from "../assets/opt/logo-metallic.webp";
import iconUser from "../assets/fig/icon-user.svg";
import iconMail from "../assets/fig/icon-mail.svg";
import iconLock from "../assets/fig/icon-lock.svg";
import iconEyeOff from "../assets/fig/icon-eye-off.svg";
import iconBack from "../assets/fig/icon-back.svg";
import iconGoogle from "../assets/fig/icon-google.svg";
import iconApple from "../assets/fig/icon-apple-logo.svg";
import { register } from "../api.js";
import { FEATURES, LEGAL_BASE } from "../ui/features.js";
import { goBack, navigate } from "../ui/router.js";
import "./auth.css";

// 06 Sign up
export default function SignUp({ onAuth }) {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      onAuth(await register(form.name.trim(), form.email.trim(), form.password));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <main className="fg-screen auth">
      <img className="auth__athlete" src={athlete} alt="" />
      <header className="fg-header">
        <button className="fg-back" onClick={() => goBack("/intro")} aria-label="Back"><img src={iconBack} alt="" width="24" height="24" /></button>
      </header>

      <form className="fg-content auth__form" onSubmit={submit}>
        <img className="auth__logo" src={logo} alt="FITGPT — AI Fitness Intelligence" />
        <div className="auth__title">
          <h1 className="fg-h1">Create your account</h1>
          <p className="fg-sub">Start your AI-powered fitness journey.</p>
        </div>

        <label className="fg-field">
          <img src={iconUser} alt="" />
          <input placeholder="Full name" value={form.name} onChange={set("name")} required maxLength={100} autoComplete="name" aria-label="Full name" />
        </label>
        <label className="fg-field">
          <img src={iconMail} alt="" />
          <input type="email" placeholder="Email address" value={form.email} onChange={set("email")} required autoComplete="email" aria-label="Email address" />
        </label>
        <label className="fg-field">
          <img src={iconLock} alt="" />
          <input type={show ? "text" : "password"} placeholder="Password (8+ characters)" value={form.password} onChange={set("password")}
            required minLength={8} autoComplete="new-password" aria-label="Password" />
          <button type="button" className="fg-eye" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>
            <img src={iconEyeOff} alt="" style={{ opacity: show ? 0.45 : 1 }} />
          </button>
        </label>

        {error && <p className="fg-error" role="alert">{error}</p>}
        <button className="fg-btn fg-btn--primary auth__submit" disabled={busy}>{busy ? "Creating account…" : "Create Account"}</button>

        {FEATURES.socialLogin && (
          <>
            <div className="fg-divider">Or continue with</div>
            <div className="auth__social">
              <button type="button" className="fg-btn fg-btn--glass"><img src={iconGoogle} alt="" width="20" height="20" />Google</button>
              <button type="button" className="fg-btn fg-btn--glass"><img src={iconApple} alt="" width="26" height="26" />Apple</button>
            </div>
          </>
        )}

        <p className="auth__switch">
          Already have an account? <button type="button" className="fg-link" onClick={() => navigate("/login")}>Sign in</button>
        </p>
        <p className="fg-legal auth__legal">
          By creating an account, you agree to our<br />
          <a href={`${LEGAL_BASE}/terms.html`} target="_blank" rel="noreferrer">Terms of Service</a> and{" "}
          <a href={`${LEGAL_BASE}/privacy.html`} target="_blank" rel="noreferrer">Privacy Policy</a>. You must be 16 or older.
        </p>
      </form>
    </main>
  );
}
