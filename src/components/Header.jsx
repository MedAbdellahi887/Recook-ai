import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Moon, PanelLeft, Sun } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { checkHealth, isDemo } from "../services/chatService";

const TITLES = { "/recipes": "Mes recettes", "/favorites": "Favoris", "/settings": "Paramètres" };

function Status() {
  const [online, setOnline] = useState(null);
  useEffect(() => {
    if (isDemo) return;
    let alive = true;
    const ping = () => checkHealth().then((ok) => alive && setOnline(ok));
    ping();
    const id = setInterval(ping, 30000);
    return () => { alive = false; clearInterval(id); };
  }, []);
  if (isDemo) return <span className="text-xs font-medium text-muted">Démo</span>;
  if (online === null) return null;
  return (
    <span className="flex items-center gap-2 text-xs font-medium text-muted" title={online ? "Le serveur répond" : "Le serveur ne répond pas"}>
      <span className={`h-2 w-2 rounded-full ${online ? "bg-success" : "bg-danger"}`} aria-hidden="true" />
      {online ? "Connecté" : "Hors ligne"}
    </span>
  );
}

export default function Header({ open, onMenu, chat }) {
  const { theme, toggle } = useTheme();
  const { pathname } = useLocation();
  const title = TITLES[pathname] || chat.active?.title || "Nouvelle conversation";
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-2 sm:px-4">
      {!open && (
        <button className="icon-btn" onClick={onMenu} aria-expanded={open} aria-controls="sidebar" aria-label="Ouvrir le menu">
          <PanelLeft size={20} />
        </button>
      )}
      <p className="min-w-0 flex-1 truncate px-2 text-sm font-semibold">{title}</p>
      <Status />
      <button className="icon-btn" onClick={toggle} aria-label={theme === "dark" ? "Passer en mode clair" : "Passer en mode sombre"}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={theme} initial={{ rotate: -90, scale: 0.5, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: 90, scale: 0.5, opacity: 0 }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}>
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </motion.span>
        </AnimatePresence>
      </button>
    </header>
  );
}
