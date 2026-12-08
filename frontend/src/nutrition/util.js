import breakfast from "../assets/opt/n/meal-breakfast.webp";
import lunch from "../assets/opt/n/meal-lunch.webp";
import snack from "../assets/opt/n/meal-snack.webp";
import dinner from "../assets/opt/n/meal-dinner.webp";

export const MEALS = ["breakfast", "lunch", "snack", "dinner"];
export const MEAL_LABEL = { breakfast: "Breakfast", lunch: "Lunch", snack: "Snack", dinner: "Dinner" };
export const MEAL_IMG = { breakfast, lunch, snack, dinner };

const pad = (n) => String(n).padStart(2, "0");
export const iso = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromIso = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const mealNow = (h = new Date().getHours()) => (h < 11 ? "breakfast" : h < 16 ? "lunch" : h < 19 ? "snack" : "dinner");
export const n0 = (v) => Math.round(v || 0).toLocaleString("en-IN");

export const itemTotals = (it) => ({ kcal: it.kcal * it.qty, protein_g: it.protein_g * it.qty, carbs_g: it.carbs_g * it.qty, fat_g: it.fat_g * it.qty });
export function sumItems(items) {
  return items.reduce((a, it) => { const t = itemTotals(it); return { kcal: a.kcal + t.kcal, protein_g: a.protein_g + t.protein_g, carbs_g: a.carbs_g + t.carbs_g, fat_g: a.fat_g + t.fat_g }; },
    { kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0 });
}
export const qtyLabel = (q) => ({ 0.25: "¼", 0.5: "½", 0.75: "¾", 1.5: "1½", 2.5: "2½" }[q] || String(q));
export const portionText = (it) => (it.qty === 1 ? it.portion : `${qtyLabel(it.qty)} × ${it.portion}`);

// The meal being built or edited (photo result, search, portions) survives moving between screens.
const KEY = "fitgpt-meal-draft";
export const readDraft = () => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; } };
export const writeDraft = (d) => { try { sessionStorage.setItem(KEY, JSON.stringify(d)); } catch { /* optional */ } };
export const clearDraft = () => { try { sessionStorage.removeItem(KEY); } catch { /* optional */ } };
export const newDraft = (extra = {}) => ({ id: null, day: iso(), meal: mealNow(), source: "search", items: [], ...extra });

/** Shrinks a photo to at most 1024 px and returns a JPEG data URL (keeps uploads small). */
export function compressImage(file, max = 1024) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("That file isn't a photo we can read.")); };
    img.src = url;
  });
}
