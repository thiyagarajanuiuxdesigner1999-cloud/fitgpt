const BASE = import.meta.env.VITE_API_URL || "";
const TOKEN_KEY = "fitgpt-token";

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}
export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch { /* storage unavailable */ }
}

async function request(path, { method = "GET", body, signal } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, {
    method, headers, signal, body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 401 && token) onUnauthorized();
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const detail = typeof err.detail === "string" ? err.detail
      : err.detail?.message ? err.detail.message
      : Array.isArray(err.detail) ? "Please check the form values." : `Request failed (${res.status})`;
    const error = new Error(detail);
    error.status = res.status;
    error.code = err.detail?.code; // "limit_reached" when a free-plan limit is hit
    if (err.detail && typeof err.detail === "object" && !Array.isArray(err.detail)) error.detail = err.detail;
    throw error;
  }
  return res;
}
const json = async (...args) => (await request(...args)).json();

// Auth
export const register = (name, email, password) => json("/api/auth/register", { method: "POST", body: { name, email, password } });
export const login = (email, password) => json("/api/auth/login", { method: "POST", body: { email, password } });
export const me = () => json("/api/auth/me");
export const saveProfile = (profile) => json("/api/profile", { method: "PUT", body: profile });

// Public
export const getHealth = () => json("/api/health");
export const getMetrics = (profile) => json("/api/metrics", { method: "POST", body: profile });

// History and plans
export const getHistory = (limit = 50) => json(`/api/history?limit=${limit}`);
export const clearHistory = () => request("/api/history", { method: "DELETE" });
export const createPlan = (payload) => json("/api/plan", { method: "POST", body: payload });
export const getPlans = () => json("/api/plans");
export const updatePlan = (id, plan) => json(`/api/plans/${id}`, { method: "PUT", body: plan });
export const deletePlan = (id) => request(`/api/plans/${id}`, { method: "DELETE" });

/** Streams the chat reply, calling onToken for each chunk as it arrives. */
export async function streamChat(messages, profile, onToken, signal) {
  let language = "English";
  try { language = localStorage.getItem("fitgpt-language") || "English"; } catch { /* optional */ }
  const res = await request("/api/chat", { method: "POST", body: { messages, profile, language }, signal });
  if (!res.body) throw new Error("Streaming not supported by this browser");
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    onToken(decoder.decode(value, { stream: true }));
  }
}

// Weight progress
export const getProgress = () => json("/api/progress");
export const logWeight = (day, weight_kg) => json("/api/progress", { method: "POST", body: { day, weight_kg } });
export const deleteWeight = (id) => request(`/api/progress/${id}`, { method: "DELETE" });

// Account deletion (required by App Store / Google Play)
export const deleteAccount = (password) => request("/api/auth/delete-account", { method: "POST", body: { password } });

// FitGPT Pro
export const getBillingStatus = () => json("/api/billing/status");

// Workout logging
export const saveWorkout = (w) => json("/api/workouts", { method: "POST", body: w });
export const getWorkouts = () => json("/api/workouts?limit=200");
export const getWorkout = (id) => json(`/api/workouts/${id}`);

// Nutrition
export const getNutritionDay = (day) => json(`/api/nutrition/day?day=${day}`);
export const getNutritionDays = (end, days = 14) => json(`/api/nutrition/days?end=${end}&days=${days}`);
export const getMealPlan = (day) => json(`/api/nutrition/plan?day=${day}`);
export const searchFoods = (q) => json(`/api/foods?q=${encodeURIComponent(q)}`);
export const getRecentFoods = () => json("/api/foods/recent");
export const addCustomFood = (f) => json("/api/foods/custom", { method: "POST", body: f });
export const logMeal = (m) => json("/api/meals", { method: "POST", body: m });
export const updateMeal = (id, m) => json(`/api/meals/${id}`, { method: "PUT", body: m });
export const deleteMeal = (id) => request(`/api/meals/${id}`, { method: "DELETE" });
export const analyzeMeal = (image) => json("/api/meals/analyze", { method: "POST", body: { image } });
export const logWater = (day, ml) => json("/api/water", { method: "POST", body: { day, ml } });
export const deleteWater = (id) => request(`/api/water/${id}`, { method: "DELETE" });

// Profile and body measurements (55, 68, 73, 52/91)
export const updateMe = (name) => json("/api/auth/me", { method: "PUT", body: { name } });
export const changePassword = (current_password, new_password) => request("/api/auth/change-password", { method: "POST", body: { current_password, new_password } });
export const getMeasurements = () => json("/api/measurements");
export const saveMeasurement = (m) => json("/api/measurements", { method: "POST", body: m });
export const deleteMeasurement = (id) => request(`/api/measurements/${id}`, { method: "DELETE" });

// 63 Download my data: the whole account as a JSON file
export async function exportData() {
  const res = await request("/api/auth/export");
  return res.blob();
}

// 72 Help and support
export const sendFeedback = (kind, message, page) => json("/api/feedback", { method: "POST", body: { kind, message, page } });
