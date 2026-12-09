import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, ChevronDown, Heart } from "lucide-react";
import RecipeCard from "../components/RecipeCard";

function Row({ r, chat }) {
  const [open, setOpen] = useState(false);
  const id = `rec-${r.title.replace(/\W+/g, "-")}`;
  const fav = chat.isFavorite(r);
  return (
    <li className="border-b border-line">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls={id}
        className="group flex min-h-[4rem] w-full items-center gap-4 py-3 text-left">
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-lg font-semibold transition-colors duration-fast group-hover:text-accent-ink">{r.title}</span>
          <span className="mt-0.5 block truncate text-sm text-muted">
            {[r.prep_time && `Prép. ${r.prep_time}`, r.cook_time && `Cuisson ${r.cook_time}`, `${r.ingredients.length} ingrédients`].filter(Boolean).join(" · ")}
          </span>
        </span>
        {fav && <Heart size={16} className="shrink-0 fill-current text-accent-ink" aria-label="Favori" />}
        <ChevronDown size={18} className={`shrink-0 text-muted transition-transform duration-base ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div id={id} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }} className="overflow-hidden">
            <div className="pb-5"><RecipeCard recipe={r} inList isFav={fav} onFav={() => chat.toggleFavorite(r)} notify={chat.notify} /></div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

export default function Favorites({ chat, all = false }) {
  const nav = useNavigate();
  const source = all ? chat.conversations.flatMap((c) => c.messages).filter((m) => m.type === "recipe") : chat.favorites;
  const list = [...new Map(source.map((r) => [r.title, r])).values()];
  const Icon = all ? BookOpen : Heart;
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl px-4 pb-12 pt-8 sm:pt-12">
        <div className="flex items-end justify-between gap-4">
          <h1 className="font-display text-4xl font-semibold tracking-tight">{all ? "Mes recettes" : "Favoris"}</h1>
          {list.length > 0 && <p className="pb-1 text-sm tabular-nums text-muted">{list.length} recette{list.length > 1 ? "s" : ""}</p>}
        </div>
        <p className="mt-2 text-sm text-muted">
          {all ? "Toutes les recettes proposées dans tes conversations." : "Les recettes que tu as gardées de côté."}
        </p>

        {list.length === 0 ? (
          <div className="mt-10 flex flex-col items-start gap-3 rounded-lg border border-dashed border-line p-8">
            <Icon size={28} className="text-muted" aria-hidden="true" />
            <p className="font-semibold">{all ? "Aucune recette pour l'instant" : "Aucun favori pour l'instant"}</p>
            <p className="max-w-[44ch] text-sm leading-relaxed text-muted">
              {all ? "Dis à ReCook ce que tu as dans ton frigo : chaque recette proposée sera rangée ici." : "Touche le cœur d'une recette pour la retrouver ici."}
            </p>
            <button className="btn-primary mt-2" onClick={() => { chat.newChat(); nav("/"); }}>Trouver une recette</button>
          </div>
        ) : (
          <ul className="mt-6 border-t border-line">{list.map((r) => <Row key={r.title} r={r} chat={chat} />)}</ul>
        )}
      </div>
    </div>
  );
}
