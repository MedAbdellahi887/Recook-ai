import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { flushSync } from "react-dom";

/* Préférence : "light" | "dark" | "system". Le thème affiché (resolved) est "light" ou "dark". */
const Ctx = createContext({ pref: "system", theme: "light", setPref: () => {}, toggle: () => {} });

const KEY = "rc_theme";
const media = () => window.matchMedia("(prefers-color-scheme: dark)");
const readPref = () => { try { return localStorage.getItem(KEY) || "system"; } catch { return "system"; } };
const resolve = (pref) => (pref === "system" ? (media().matches ? "dark" : "light") : pref);
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function paint(theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  // Barre du navigateur mobile assortie au fond du thème.
  const bg = getComputedStyle(root).getPropertyValue("--c-bg").trim();
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) { meta = document.createElement("meta"); meta.name = "theme-color"; document.head.appendChild(meta); }
  meta.content = `rgb(${bg})`;
}

/* Change le thème avec un dévoilement circulaire depuis (x, y) quand le navigateur le permet. */
function transition(apply, origin) {
  const root = document.documentElement;
  if (reduced()) { apply(); return; }
  if (document.startViewTransition) {
    const x = origin?.x ?? window.innerWidth - 40, y = origin?.y ?? 28;
    const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    root.style.setProperty("--vt-x", `${x}px`);
    root.style.setProperty("--vt-y", `${y}px`);
    root.style.setProperty("--vt-r", `${r}px`);
    document.startViewTransition(() => flushSync(apply));
    return;
  }
  // Navigateurs sans View Transitions : fondu doux des couleurs.
  root.classList.add("theme-fade");
  apply();
  setTimeout(() => root.classList.remove("theme-fade"), 450);
}

export function ThemeProvider({ children }) {
  const [pref, setPrefState] = useState(readPref);
  const [theme, setTheme] = useState(() => resolve(readPref()));

  useEffect(() => { paint(theme); }, [theme]);

  // En mode « Système », suit le réglage de l'appareil en direct.
  useEffect(() => {
    if (pref !== "system") return;
    const mq = media();
    const on = () => transition(() => setTheme(mq.matches ? "dark" : "light"));
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [pref]);

  const setPref = useCallback((next, origin) => {
    try { localStorage.setItem(KEY, next); } catch { /* stockage plein : le choix reste actif pour cette visite */ }
    const nextTheme = resolve(next);
    setPrefState(next);
    const shown = document.documentElement.classList.contains("dark") ? "dark" : "light";
    if (nextTheme === shown) return;
    transition(() => setTheme(nextTheme), origin);
  }, []);

  const toggle = useCallback((origin) => {
    const current = document.documentElement.classList.contains("dark") ? "dark" : "light";
    setPref(current === "dark" ? "light" : "dark", origin);
  }, [setPref]);

  return <Ctx.Provider value={{ pref, theme, setPref, toggle }}>{children}</Ctx.Provider>;
}

export const useTheme = () => useContext(Ctx);

/* Centre d'un élément cliqué, pour faire partir le cercle de là. */
export const originOf = (e) => {
  const r = e?.currentTarget?.getBoundingClientRect?.();
  if (r) return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  return undefined;
};
