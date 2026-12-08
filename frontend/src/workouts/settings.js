// Workout settings (82), kept on this device.
const KEY = "fitgpt-workout-settings";

export const DEFAULTS = { rest: 0, autoRest: true, sound: true, keepAwake: true, countdown: false, step: 2.5, warmup: true };
export const REST_CHOICES = [[0, "As planned"], [45, "45 s"], [60, "60 s"], [90, "90 s"], [120, "2 min"], [180, "3 min"]];
export const STEP_CHOICES = [1, 2.5, 5];

export function loadSettings() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return { ...DEFAULTS }; }
}

export function saveSettings(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage is optional */ }
}

let audio;
/** Short beep for the rest timer; silently does nothing where audio isn't available. */
export function beep(ms = 140, freq = 880) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.frequency.value = freq;
    g.gain.value = 0.15;
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + ms / 1000);
  } catch { /* no audio */ }
}

export const buzz = (pattern) => { try { navigator.vibrate?.(pattern); } catch { /* no vibration */ } };

// Training weekdays (Monday = 0) for each plan day, when the plan doesn't store its own.
const SPREAD = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 5], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] };
export function scheduleOf(plan) {
  const n = plan?.days?.length || 0;
  const s = plan?.schedule;
  if (Array.isArray(s) && s.length === n && new Set(s).size === n) return s;
  return SPREAD[n] || [];
}
export const weekday = (d) => (d.getDay() + 6) % 7;
