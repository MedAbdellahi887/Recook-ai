import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { CircleAlert, Check } from "lucide-react";
import { useChat } from "./hooks/useChat";
import { isDemo } from "./services/chatService";
import { useTheme } from "./context/ThemeContext";
import { isDesktop } from "./utils/helpers";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import Chat from "./pages/Chat";
import Favorites from "./pages/Favorites";
import Settings from "./pages/Settings";

const Page = ({ children }) => (
  <motion.div className="h-full" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
    {children}
  </motion.div>
);

export default function App() {
  const chat = useChat();
  const loc = useLocation();
  const nav = useNavigate();
  const { toggle: toggleTheme } = useTheme();
  const [open, setOpen] = useState(isDesktop);

  useEffect(() => {
    if (!open || isDesktop()) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    const focusComposer = () => setTimeout(() => document.getElementById("composer")?.focus(), 60);
    const onKey = (e) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); chat.newChat(); nav("/"); focusComposer(); }
      else if (e.key === "D" && e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && !typing) { e.preventDefault(); toggleTheme(); }
      else if (e.key === "/" && !typing) { e.preventDefault(); if (loc.pathname !== "/") nav("/"); focusComposer(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [chat, nav, loc.pathname, toggleTheme]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex h-dvh overflow-hidden bg-bg">
        <Sidebar open={open} onClose={() => setOpen(false)} chat={chat} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Header open={open} onMenu={() => setOpen((o) => !o)} chat={chat} />
          {isDemo && (
            <p className="border-b border-line bg-accent-soft px-4 py-2 text-center text-xs font-medium text-accent-ink">
              Mode démonstration : aucun serveur n'est connecté, les réponses sont des exemples.
            </p>
          )}
          <main className="min-h-0 flex-1">
            <AnimatePresence mode="wait">
              <Routes location={loc} key={loc.pathname}>
                <Route path="/" element={<Page><Chat chat={chat} /></Page>} />
                <Route path="/recipes" element={<Page><Favorites chat={chat} all /></Page>} />
                <Route path="/favorites" element={<Page><Favorites chat={chat} /></Page>} />
                <Route path="/settings" element={<Page><Settings chat={chat} /></Page>} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </AnimatePresence>
          </main>
        </div>
        <div className="pointer-events-none fixed inset-x-0 bottom-32 z-50 flex flex-col items-center gap-2 px-4" role="status" aria-live="polite">
          <AnimatePresence>
            {chat.toasts.map((t) => (
              <motion.div key={t.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }} transition={{ duration: 0.2 }}
                className="flex items-center gap-2 rounded-full bg-inverse px-4 py-2.5 text-sm font-medium text-inverse-fg shadow-pop">
                {t.type === "error" ? <CircleAlert size={16} aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
                <span>{t.type === "error" && <span className="sr-only">Erreur : </span>}{t.text}</span>
                {t.action && (
                  <button className="pointer-events-auto -my-1 -mr-2 ml-1 rounded-full px-3 py-1 font-semibold underline-offset-2 hover:underline focus-visible:outline-inverse-fg"
                    onClick={() => { t.action.run(); chat.dismiss(t.id); }}>{t.action.label}</button>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}
