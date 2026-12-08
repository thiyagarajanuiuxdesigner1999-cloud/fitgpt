import assert from "node:assert/strict";
import { groupSessions, searchSessions, toSessions } from "./sessions.js";

const t = (iso) => new Date(iso).toISOString();
const rows = [
  { id: 1, role: "user", content: "20-minute home workout please", created_at: t("2026-12-06T08:00:00") },
  { id: 2, role: "assistant", content: "Here's a circuit you can do", created_at: t("2026-12-06T08:00:10") },
  { id: 3, role: "user", content: "Knee pain during squats", created_at: t("2026-12-08T08:00:00") },
  { id: 4, role: "assistant", content: "Try box squats and lighter load", created_at: t("2026-12-08T08:02:00") },
  { id: 5, role: "user", content: "Pre-workout meal ideas?", created_at: t("2026-12-08T09:00:00") },
  { id: 6, role: "assistant", content: "Banana and peanut butter", created_at: t("2026-12-08T09:00:05") },
];

// gap splits 1–2 from 3–6; the marker after id 4 splits 3–4 from 5–6
const s = toSessions(rows, [4]);
assert.equal(s.length, 3);
assert.deepEqual(s.map((x) => [x.from, x.to]), [[5, 6], [3, 4], [1, 2]]);
assert.equal(s[0].title, "Pre-workout meal ideas?");
assert.match(s[0].preview, /^Coach: Banana/);
assert.equal(toSessions(rows).length, 2); // without the marker 3–6 is one chat
assert.equal(toSessions([]).length, 0);

const g = groupSessions(s, new Date("2026-12-08T12:00:00"));
assert.deepEqual(g.map(([k, l]) => [k, l.length]), [["TODAY", 2], ["THIS WEEK", 1]]);
assert.equal(g[1][1][0].label, "Sun");

assert.deepEqual(searchSessions(s, rows, "box squats").map((x) => x.from), [3]);
assert.equal(searchSessions(s, rows, "  ").length, 3);
console.log("sessions tests passed");
