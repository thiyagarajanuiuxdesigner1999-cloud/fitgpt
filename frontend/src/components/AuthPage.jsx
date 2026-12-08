import { useState } from "react";
import { login, register } from "../api.js";

const LEGAL = import.meta.env.VITE_API_URL || "";

export default function AuthPage({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = mode === "login"
        ? await login(form.email, form.password)
        : await register(form.name, form.email, form.password);
      onAuth(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth card">
      <h2>{mode === "login" ? "Welcome back" : "Create your account"}</h2>
      <p className="note">Your profile, chats and workout plans are saved to your account.</p>
      <form onSubmit={submit}>
        {mode === "register" && (
          <label>Name<input value={form.name} onChange={set("name")} required maxLength={100} autoComplete="name" /></label>
        )}
        <label>Email<input type="email" value={form.email} onChange={set("email")} required autoComplete="email" /></label>
        <label>Password
          <input type="password" value={form.password} onChange={set("password")} required minLength={mode === "register" ? 8 : 1}
            autoComplete={mode === "login" ? "current-password" : "new-password"} />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="primary" type="submit" disabled={loading}>
          {loading ? "Please wait…" : mode === "login" ? "Log in" : "Sign up"}
        </button>
      </form>
      {mode === "register" && (
        <p className="note">
          By signing up you agree to the <a href={`${LEGAL}/terms.html`} target="_blank" rel="noreferrer">Terms</a> and{" "}
          <a href={`${LEGAL}/privacy.html`} target="_blank" rel="noreferrer">Privacy Policy</a>. You must be 16 or older.
        </p>
      )}
      <button className="link" type="button" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>
        {mode === "login" ? "New here? Create an account" : "Already have an account? Log in"}
      </button>
    </div>
  );
}
