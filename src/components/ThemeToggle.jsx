import { useId } from "react";
import { motion } from "framer-motion";
import { originOf, useTheme } from "../context/ThemeContext";

const SPRING = { type: "spring", stiffness: 260, damping: 22 };
const RAYS = [0, 45, 90, 135, 180, 225, 270, 315];

/* Soleil qui se transforme en lune : les rayons rentrent, un croissant se creuse. */
export function SunMoon({ dark, size = 18 }) {
  const id = useId().replace(/:/g, "");
  return (
    <motion.svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true"
      initial={false} animate={{ rotate: dark ? 0 : 40 }} transition={SPRING}>
      <mask id={`m${id}`}>
        <rect x="0" y="0" width="24" height="24" fill="white" />
        <motion.circle r="9" fill="black" initial={false} animate={{ cx: dark ? 17 : 30, cy: dark ? 7 : 0 }} transition={SPRING} />
      </mask>
      <motion.circle cx="12" cy="12" fill="currentColor" mask={`url(#m${id})`}
        initial={false} animate={{ r: dark ? 9 : 4.5 }} transition={SPRING} />
      <motion.g stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ originX: "50%", originY: "50%", transformBox: "view-box" }}
        initial={false} animate={{ opacity: dark ? 0 : 1, scale: dark ? 0.4 : 1, rotate: dark ? -45 : 0 }} transition={SPRING}>
        {RAYS.map((a) => {
          const r1 = 7.5, r2 = 9.5, t = (a * Math.PI) / 180;
          return <line key={a} x1={12 + r1 * Math.cos(t)} y1={12 + r1 * Math.sin(t)} x2={12 + r2 * Math.cos(t)} y2={12 + r2 * Math.sin(t)} />;
        })}
      </motion.g>
    </motion.svg>
  );
}

export default function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";
  const label = dark ? "Passer en mode clair (Maj+D)" : "Passer en mode sombre (Maj+D)";
  return (
    <motion.button className="icon-btn" onClick={(e) => toggle(originOf(e))} aria-label={label} title={label}
      aria-keyshortcuts="Shift+D" whileTap={{ scale: 0.88 }}>
      <SunMoon dark={!dark} />
    </motion.button>
  );
}
