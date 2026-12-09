import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { PanelLeft } from "lucide-react";
import ThemeToggle from "./ThemeToggle";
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
      <ThemeToggle />
    </header>
  );
}
