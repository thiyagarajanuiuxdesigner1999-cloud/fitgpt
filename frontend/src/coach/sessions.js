// 74 Coach history: split the saved message log into separate chats.
// A new chat starts after a 3-hour gap, or where a "new chat" marker says so.

export const GAP_MS = 3 * 60 * 60 * 1000;
const STARTS = "fitgpt-chat-starts"; // message ids where the user tapped "New chat"

export function readStarts() {
  try { return JSON.parse(localStorage.getItem(STARTS) || "[]"); } catch { return []; }
}
export function markNewChat(afterId) {
  try {
    const s = new Set(readStarts()); s.add(Number(afterId) || 0);
    localStorage.setItem(STARTS, JSON.stringify([...s].slice(-200)));
  } catch { /* optional */ }
}

const short = (t, n) => (t.length > n ? `${t.slice(0, n).trim()}…` : t);

/** Rows ({id, role, content, created_at}) oldest first → chats newest first. */
export function toSessions(rows, starts = []) {
  const marks = [...starts].map(Number).sort((a, b) => a - b);
  const sessions = [];
  let cur = null;
  let prevAt = 0;
  for (const r of rows) {
    const at = new Date(r.created_at).getTime();
    const markBetween = cur && marks.some((m) => m >= cur.to && m < r.id);
    if (!cur || at - prevAt > GAP_MS || markBetween) {
      cur = { from: r.id, to: r.id, messages: [], at };
      sessions.push(cur);
    }
    cur.to = r.id;
    cur.messages.push(r);
    cur.at = at;
    prevAt = at;
  }
  return sessions.map((s) => {
    const firstUser = s.messages.find((m) => m.role === "user")?.content || "Chat";
    const last = s.messages[s.messages.length - 1];
    return {
      from: s.from, to: s.to, at: s.at, count: s.messages.length,
      title: short(firstUser.replace(/\s+/g, " ").trim(), 40),
      preview: `${last.role === "user" ? "You" : "Coach"}: ${short(last.content.replace(/\s+/g, " ").trim(), 40)}`,
    };
  }).reverse();
}

const day = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** "Today" / "This week" / "Earlier" groups, with a short time label per chat. */
export function groupSessions(sessions, now = new Date()) {
  const today = day(now);
  const groups = [["TODAY", []], ["THIS WEEK", []], ["EARLIER", []]];
  for (const s of sessions) {
    const d = new Date(s.at);
    const diff = (today - day(d)) / 86400000;
    let label, g;
    if (diff < 1) { g = 0; label = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }); }
    else if (diff < 7) { g = 1; label = d.toLocaleDateString("en-GB", { weekday: "short" }); }
    else { g = 2; label = d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }); }
    groups[g][1].push({ ...s, label });
  }
  return groups.filter(([, list]) => list.length);
}

export function searchSessions(sessions, rows, q) {
  const t = q.trim().toLowerCase();
  if (!t) return sessions;
  return sessions.filter((s) => rows.some((r) => r.id >= s.from && r.id <= s.to && r.content.toLowerCase().includes(t)));
}
