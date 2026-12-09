export const uid = () => crypto.randomUUID?.() || Math.random().toString(36).slice(2);

export const LANGUES = ["Français", "English", "العربية"];
export const REGIMES = ["Aucun (tout)", "Halal", "Végétarien", "Sans gluten", "Rapide (moins de 15 min)"];
export const regimeLabel = (r) => (r === "Aucun (tout)" ? "Sans restriction" : r);
export const USTENSILES = ["Poêle", "Casserole", "Four", "Micro-ondes", "Mixeur"];
export const DEFAULT_SETTINGS = { name: "Chef", langue: "Français", regime: REGIMES[0], tempsMax: 30, ustensiles: ["Poêle", "Casserole"] };

export const messageToText = (m) =>
  m.type === "recipe"
    ? [m.title, m.description, `Préparation : ${m.prep_time} | Cuisson : ${m.cook_time} | Portions : ${m.servings}`, "", "Ingrédients :",
        ...m.ingredients.map((i) => `- ${i}`), "", "Étapes :", ...m.steps.map((s, i) => `${i + 1}. ${s}`),
        m.tips ? `\nConseil du chef : ${m.tips}` : ""].join("\n")
    : m.content || m.text || "";

// Redimensionne l'image (max 800px) pour limiter le poids envoyé et stocké.
export const fileToDataUrl = (file, max = 800) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = img.width * k; c.height = img.height * k;
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.75));
    };
    img.onerror = () => reject(new Error("Image illisible"));
    img.src = url;
  });

// Point de rupture « bureau » (= écran lg de Tailwind, 64rem).
export const DESKTOP_QUERY = "(min-width: 64rem)";
export const isDesktop = () => window.matchMedia(DESKTOP_QUERY).matches;

// Miniature légère (~15 Ko) gardée dans l'historique à la place de la photo complète.
export const makeThumb = (dataUrl, max = 240) =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL("image/jpeg", 0.6));
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });

// ---------- Portions : met à l'échelle la quantité en tête d'ingrédient ----------
const FRACS = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3 };
const QTY = /^(\d+\s*\/\s*\d+|\d+(?:[.,]\d+)?|[½¼¾⅓⅔])(\s*(?:à|-)\s*(\d+(?:[.,]\d+)?))?/;
const num = (s) => (FRACS[s] ?? (s.includes("/") ? s.split("/").reduce((a, b) => +a / +b) : parseFloat(s.replace(",", "."))));
const fmt = (n) => {
  if (n >= 10) return String(Math.round(n));
  const whole = Math.floor(n), rest = n - whole;
  const f = [[0.25, "¼"], [1 / 3, "⅓"], [0.5, "½"], [2 / 3, "⅔"], [0.75, "¾"]].find(([v]) => Math.abs(rest - v) < 0.04);
  if (f) return whole ? `${whole} ${f[1]}` : f[1];
  return String(Math.round(n * 10) / 10).replace(".", ",");
};
export function scaleIngredient(text, factor) {
  if (factor === 1) return text;
  const m = text.match(QTY);
  if (!m) return text;
  const a = fmt(num(m[1]) * factor);
  const b = m[3] ? `${m[2].match(/\s*(?:à|-)\s*/)[0]}${fmt(num(m[3]) * factor)}` : "";
  return a + b + text.slice(m[0].length);
}
export const parseServings = (s) => { const m = String(s || "").match(/\d+/); return m ? +m[0] : null; };

// ---------- Minuteur : trouve « 10 min », « 3-4 minutes », « 1 h » dans une étape ----------
export function stepMinutes(step) {
  const h = step.match(/(\d+(?:[.,]\d+)?)\s*(?:h|heures?)\b/i);
  if (h) return Math.round(parseFloat(h[1].replace(",", ".")) * 60);
  const m = step.match(/(\d+)(?:\s*(?:-|à|a)\s*(\d+))?\s*(?:min|minutes?)\b/i);
  return m ? +(m[2] || m[1]) : null;
}
export const fmtClock = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;

// Petit carillon (Web Audio) quand un minuteur se termine.
export function chime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.18, 0.36].forEach((t, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = [880, 1108, 1318][i];
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.5);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.55);
    });
    navigator.vibrate?.([120, 80, 120]);
  } catch { /* audio indisponible */ }
}
