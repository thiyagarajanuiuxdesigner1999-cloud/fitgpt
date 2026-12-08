// 92 Progress photos are private: kept only on this device in IndexedDB, never uploaded.
const DB = "fitgpt-photos";
const STORE = "photos";

function open() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) { reject(new Error("This browser can't save photos")); return; }
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id", autoIncrement: true });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Couldn't open photo storage"));
  });
}

function run(mode, fn) {
  return open().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const out = fn(tx.objectStore(STORE));
    tx.oncomplete = () => { db.close(); resolve(out?.result); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  }));
}

/** All photos, oldest first: { id, pose, day, blob }. */
export const listPhotos = () => run("readonly", (s) => s.getAll()).then((rows) => (rows || []).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.id - b.id)));
export const addPhoto = (photo) => run("readwrite", (s) => s.add(photo));
export const removePhoto = (id) => run("readwrite", (s) => s.delete(id));
export const countPhotos = () => run("readonly", (s) => s.count()).catch(() => 0);

/** Shrinks a camera photo to a JPEG blob (max 1280 px) so storage stays small. */
export function shrink(file, max = 1280) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't read that photo"))), "image/jpeg", 0.85);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Couldn't read that photo")); };
    img.src = url;
  });
}
