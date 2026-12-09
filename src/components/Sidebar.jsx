import { motion, AnimatePresence } from "framer-motion";
import { NavLink, useNavigate } from "react-router-dom";
import { isDesktop, regimeLabel } from "../utils/helpers";
import { BookOpen, ChefHat, Heart, PanelLeft, Plus, Settings, Trash2 } from "lucide-react";

const link = ({ isActive }) =>
  `flex min-h-[2.5rem] items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors duration-fast ${
    isActive ? "bg-surface text-ink shadow-sm" : "text-muted hover:bg-line/50 hover:text-ink"}`;

function group(convs) {
  const day = 86400000, now = new Date().setHours(0, 0, 0, 0);
  const out = [["Aujourd'hui", []], ["7 derniers jours", []], ["Plus ancien", []]];
  for (const c of convs) {
    const t = c.createdAt || 0;
    out[t >= now ? 0 : t >= now - 6 * day ? 1 : 2][1].push(c);
  }
  return out.filter(([, l]) => l.length);
}

export default function Sidebar({ open, onClose, chat }) {
  const nav = useNavigate();
  const { conversations, activeId, favorites, settings } = chat;
  const close = () => !isDesktop() && onClose();
  const go = (fn) => { fn(); nav("/"); close(); };
  return (
    <>
      <AnimatePresence>
        {open && <motion.div className="fixed inset-0 z-30 bg-ink/40 lg:hidden" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} aria-hidden="true" />}
      </AnimatePresence>
      <motion.aside id="sidebar" initial={false} animate={{ width: open ? "18rem" : "0rem" }} transition={{ type: "spring", bounce: 0, duration: 0.3 }}
        aria-label="Menu" className="fixed inset-y-0 left-0 z-40 shrink-0 overflow-hidden border-r border-line bg-sunken lg:static">
        <div className="flex h-full w-72 flex-col gap-5 p-3" inert={open ? undefined : ""}>
          <div className="flex h-10 items-center gap-2 pl-2">
            <ChefHat size={22} className="text-accent" aria-hidden="true" />
            <span className="flex-1 font-display text-lg font-semibold">ReCook</span>
            <button className="icon-btn" onClick={onClose} aria-label="Fermer le menu"><PanelLeft size={18} /></button>
          </div>

          <button className="btn-primary group w-full" onClick={() => go(chat.newChat)} aria-keyshortcuts="Control+K">
            <Plus size={18} aria-hidden="true" className="transition-transform duration-base ease-out group-hover:rotate-90" />Nouvelle conversation
            <kbd className="ml-auto hidden rounded-sm bg-ink/20 px-1.5 py-0.5 font-sans text-[0.6875rem] font-medium lg:inline">Ctrl K</kbd>
          </button>

          <nav className="space-y-0.5" aria-label="Navigation principale">
            <NavLink to="/recipes" className={link} onClick={close}><BookOpen size={18} aria-hidden="true" />Mes recettes</NavLink>
            <NavLink to="/favorites" className={link} onClick={close}>
              <Heart size={18} aria-hidden="true" />Favoris
              {favorites.length > 0 && <span className="ml-auto text-xs tabular-nums text-muted">{favorites.length}</span>}
            </NavLink>
            <NavLink to="/settings" className={link} onClick={close}><Settings size={18} aria-hidden="true" />Paramètres</NavLink>
          </nav>

          <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
            {conversations.length === 0 ? (
              <p className="px-3 text-sm leading-relaxed text-muted">Vos conversations apparaîtront ici.</p>
            ) : group(conversations).map(([label, list]) => (
              <section key={label} className="mb-4" aria-label={label}>
                <h2 className="eyebrow mb-1 px-3">{label}</h2>
                <ul className="space-y-0.5">
                  {list.map((c) => {
                    const cur = c.id === activeId;
                    return (
                      <li key={c.id} className="group relative">
                        <button onClick={() => go(() => chat.openChat(c.id))} aria-current={cur ? "page" : undefined}
                          className={`min-h-[2.5rem] w-full truncate rounded-md px-3 pr-10 text-left text-sm transition-colors duration-fast ${
                            cur ? "bg-surface font-medium text-ink shadow-sm" : "text-muted hover:bg-line/50 hover:text-ink"}`}>{c.title}</button>
                        <button onClick={() => chat.deleteChat(c.id)} aria-label={`Supprimer « ${c.title} »`}
                          className="icon-btn absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2 hover:bg-danger-soft hover:text-danger lg:opacity-0 lg:focus-visible:opacity-100 lg:group-hover:opacity-100">
                          <Trash2 size={15} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>

          <button onClick={() => { nav("/settings"); close(); }}
            className="flex items-center gap-3 rounded-md p-2 text-left transition-colors duration-fast hover:bg-line/50">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent-soft font-semibold text-accent-ink" aria-hidden="true">
              {(settings.name || "C")[0].toUpperCase()}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{settings.name || "Chef"}</span>
              <span className="block truncate text-xs text-muted">{regimeLabel(settings.regime)} · {settings.tempsMax} min max</span>
            </span>
          </button>
        </div>
      </motion.aside>
    </>
  );
}
