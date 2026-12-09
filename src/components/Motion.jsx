import { useEffect, useRef, useState } from "react";

const cssMs = (name, fb) => {
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  return Number.isFinite(v) ? v : fb;
};

/* Bouton favori : cœur qui se remplit, rebondit et lance 8 éclats. */
export function LikeButton({ liked, onToggle, className = "" }) {
  const btn = useRef(null);
  const [burst, setBurst] = useState(0); // l'état React garde la classe malgré les nouveaux rendus
  useEffect(() => {
    if (!burst) return;
    const id = setTimeout(() => setBurst(0), cssMs("--like-particle-dur", 600) + 80);
    return () => clearTimeout(id);
  }, [burst]);
  const click = () => {
    if (!liked && btn.current) {
      btn.current.querySelectorAll(".t-like-particles i").forEach((p, i) => {
        const a = (i / 8) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
        const d = 16 + Math.random() * 10;
        p.style.setProperty("--px", `${Math.cos(a) * d}px`);
        p.style.setProperty("--py", `${Math.sin(a) * d}px`);
        p.style.setProperty("--psize", (0.7 + Math.random() * 0.7).toFixed(2));
        p.style.setProperty("--pdelay", `${Math.round(Math.random() * 40)}ms`);
      });
      setBurst(0);
      requestAnimationFrame(() => setBurst(Date.now())); // relance même sur deux clics rapprochés
    }
    onToggle();
  };
  return (
    <button ref={btn} onClick={click} data-liked={liked} aria-pressed={liked}
      aria-label={liked ? "Retirer des favoris" : "Ajouter aux favoris"} title={liked ? "Retirer des favoris" : "Ajouter aux favoris"}
      className={`t-like icon-btn border border-line ${liked ? "border-accent/40 bg-accent-soft hover:bg-accent-soft" : ""} ${burst ? "is-bursting" : ""} ${className}`}>
      <span className="t-like-icon">
        <svg className="t-like-heart" width="18" height="18" viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
        </svg>
      </span>
      <span className="t-like-particles" aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <i key={i} />)}</span>
    </button>
  );
}

/* Coche dessinée au trait (case à cocher, étapes). */
export const CheckMark = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 12 12" fill="none" aria-hidden="true">
    <path d="M2.5 6.2 5 8.5l4.5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* Ligne de statut qui « réfléchit » : reflet + changement de texte. */
export function ThinkingLine({ lines }) {
  const [items, setItems] = useState([{ k: 0, text: lines[0], cls: "" }]);
  const idx = useRef(0);
  useEffect(() => {
    let alive = true, t1, t2, t3;
    const cycle = () => {
      t1 = setTimeout(() => {
        if (!alive || idx.current >= lines.length - 1) return; // on garde la dernière ligne
        const swap = cssMs("--think-swap", 150), gap = cssMs("--think-gap", 50);
        idx.current += 1;
        const k = idx.current;
        setItems((it) => [...it.map((x) => ({ ...x, cls: "is-exit" })), { k, text: lines[k], cls: "is-enter-start" }]);
        t2 = setTimeout(() => alive && setItems((it) => it.map((x) => (x.k === k ? { ...x, cls: "" } : x))), gap);
        t3 = setTimeout(() => { if (!alive) return; setItems((it) => it.filter((x) => x.k === k)); cycle(); }, swap + gap);
      }, cssMs("--think-hold", 2200));
    };
    cycle();
    return () => { alive = false; clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [lines]);
  const longest = lines.reduce((a, b) => (b.length > a.length ? b : a), "");
  return (
    <span className="t-think text-sm">
      <span className="t-think-sizer" aria-hidden="true">{longest}</span>
      {items.map((x) => <span key={x.k} className={`t-think-text ${x.cls}`} data-text={x.text}>{x.text}</span>)}
      <span className="sr-only">{items[items.length - 1].text}</span>
    </span>
  );
}

/* Active l'apparition mot à mot une image après le montage. */
export function useStreamIn(active) {
  const [on, setOn] = useState(!active);
  useEffect(() => {
    if (!active) return;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setOn(true)));
    return () => cancelAnimationFrame(id);
  }, [active]);
  return on;
}
