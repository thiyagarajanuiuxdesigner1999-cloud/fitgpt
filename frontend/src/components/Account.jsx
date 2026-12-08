import { useState } from "react";
import { deleteAccount } from "../api.js";

const LEGAL_BASE = import.meta.env.VITE_API_URL || "";

export default function Account({ user, onLogout, onDeleted }) {
  const [confirming, setConfirming] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function remove(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await deleteAccount(password);
      onDeleted();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <section className="card account">
      <h2>Account</h2>
      <p><strong>{user.name}</strong><br /><span className="note">{user.email}</span></p>
      <button type="button" onClick={onLogout}>Log out</button>

      <h3>Legal</h3>
      <p className="links">
        <a href={`${LEGAL_BASE}/privacy.html`} target="_blank" rel="noreferrer">Privacy Policy</a>
        <a href={`${LEGAL_BASE}/terms.html`} target="_blank" rel="noreferrer">Terms of Use</a>
      </p>

      <h3>Delete account</h3>
      <p className="note">
        Permanently deletes your account, profile, chat history, workout plans and progress. This cannot be undone.
      </p>
      {!confirming ? (
        <button type="button" className="danger" onClick={() => setConfirming(true)}>Delete my account</button>
      ) : (
        <form onSubmit={remove} className="delete-form">
          <label>Enter your password to confirm
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
          </label>
          {error && <p className="error">{error}</p>}
          <div className="row">
            <button type="submit" className="danger" disabled={busy || !password}>{busy ? "Deleting…" : "Delete permanently"}</button>
            <button type="button" onClick={() => { setConfirming(false); setPassword(""); setError(""); }}>Cancel</button>
          </div>
        </form>
      )}
    </section>
  );
}
