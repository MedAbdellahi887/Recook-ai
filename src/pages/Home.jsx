import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CakeSlice, Camera, Check, ChevronRight, CookingPot, GraduationCap, Plus, Salad } from "lucide-react";
import { fileToDataUrl } from "../utils/helpers";

const PANTRY = ["Œufs", "Riz", "Pâtes", "Tomates", "Oignons", "Pommes de terre", "Poulet", "Fromage", "Carottes", "Courgettes", "Pain rassis", "Lait"];

const IDEAS = [
  [CookingPot, "Une recette pour ce soir", "Propose-moi une recette savoureuse pour ce soir."],
  [Salad, "Un repas équilibré", "Aide-moi à préparer un repas équilibré et complet."],
  [CakeSlice, "Un dessert facile", "Donne-moi une idée de dessert facile et gourmand."],
  [GraduationCap, "Apprendre une technique", "Apprends-moi une technique de cuisine essentielle, étape par étape."],
];

const greeting = () => { const h = new Date().getHours(); return h < 5 || h >= 18 ? "Bonsoir" : "Bonjour"; };

export default function Home({ onPick, onPhoto, onError, settings }) {
  const [picked, setPicked] = useState([]);
  const [extra, setExtra] = useState("");
  const [custom, setCustom] = useState([]);
  const all = [...PANTRY, ...custom];
  const toggle = (i) => setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]));

  const addCustom = (e) => {
    e.preventDefault();
    const v = extra.trim().replace(/^./, (c) => c.toUpperCase());
    if (!v) return;
    if (!all.some((x) => x.toLowerCase() === v.toLowerCase())) setCustom((c) => [...c, v]);
    setPicked((p) => (p.some((x) => x.toLowerCase() === v.toLowerCase()) ? p : [...p, v]));
    setExtra("");
  };

  const findRecipe = () => onPick(`J'ai ces ingrédients : ${picked.join(", ").toLowerCase()}. Propose-moi une recette anti-gaspillage avec ce que j'ai.`);

  const photo = async (e) => {
    const f = e.target.files?.[0]; e.target.value = "";
    if (!f) return;
    if (!f.type.startsWith("image/")) return onError("Choisissez un fichier image.");
    try { onPhoto(await fileToDataUrl(f)); } catch (err) { onError(err.message); }
  };

  const prefs = [settings.regime !== "Aucun (tout)" && settings.regime, `${settings.tempsMax} min max`, settings.ustensiles.join(", ")].filter(Boolean);

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-10 pt-8 sm:pt-14">
      <motion.div className="relative" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}>
        <div className="t-glow" aria-hidden="true" />
        <p className="eyebrow relative">{greeting()}, {settings.name || "Chef"}</p>
        <h1 className="relative mt-3 max-w-[18ch] font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
          Qu'est-ce qui traîne dans ton frigo ?
        </h1>
        <p className="relative mt-4 max-w-[52ch] text-base leading-relaxed text-muted">
          Choisis ce que tu as sous la main, ReCook te propose une recette pour ne rien jeter.
        </p>
      </motion.div>

      <motion.section aria-labelledby="pantry-title" className="surface mt-8 p-4 sm:p-5"
        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.06, ease: [0.2, 0.8, 0.2, 1] }}>
        <h2 id="pantry-title" className="sr-only">Mes ingrédients</h2>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Ingrédients disponibles">
          {all.map((i, n) => (
            <motion.button key={i} type="button" className="chip" aria-pressed={picked.includes(i)} onClick={() => toggle(i)}
              initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: n < PANTRY.length ? 0.15 + n * 0.025 : 0, ease: [0.22, 1, 0.36, 1] }}>
              <AnimatePresence initial={false}>
                {picked.includes(i) && (
                  <motion.span initial={{ width: 0, opacity: 0 }} animate={{ width: 14, opacity: 1 }} exit={{ width: 0, opacity: 0 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }} className="-mr-0.5 inline-flex overflow-hidden">
                    <Check size={14} strokeWidth={2.5} aria-hidden="true" className="shrink-0" />
                  </motion.span>
                )}
              </AnimatePresence>
              {i}
            </motion.button>
          ))}
          <form onSubmit={addCustom} className="flex">
            <label htmlFor="extra" className="sr-only">Ajouter un ingrédient</label>
            <input id="extra" dir="auto" value={extra} onChange={(e) => setExtra(e.target.value)} maxLength={30} placeholder="Autre ingrédient"
              className="min-h-[2.25rem] w-36 rounded-l-full border border-r-0 border-dashed border-line bg-transparent px-3.5 text-sm outline-none placeholder:text-muted focus:border-accent" />
            <button type="submit" aria-label="Ajouter l'ingrédient" disabled={!extra.trim()}
              className="grid min-h-[2.25rem] w-9 place-items-center rounded-r-full border border-dashed border-line text-muted transition-colors duration-fast hover:text-ink disabled:opacity-40">
              <Plus size={16} />
            </button>
          </form>
        </div>

        <div className="mt-5 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center">
          <label className="btn-quiet order-last cursor-pointer sm:order-first focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent">
            <Camera size={18} aria-hidden="true" />Envoyer une photo
            <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={photo} />
          </label>
          <p className="relative overflow-hidden text-sm text-muted sm:ml-auto" aria-live="polite">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={picked.length} className="inline-block" initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}>
                {picked.length === 0 ? "Aucun ingrédient choisi" : `${picked.length} ingrédient${picked.length > 1 ? "s" : ""}`}
              </motion.span>
            </AnimatePresence>
          </p>
          <button className="btn-primary group" disabled={!picked.length} onClick={findRecipe}>
            Trouver une recette<ArrowRight size={18} aria-hidden="true" className="transition-transform duration-fast group-hover:translate-x-1" />
          </button>
        </div>
      </motion.section>

      <p className="mt-3 text-sm text-muted">
        Adapté à toi : {prefs.join(" · ")}.{" "}
        <Link to="/settings" className="font-medium text-accent-ink underline decoration-line underline-offset-4 hover:decoration-current">Modifier</Link>
      </p>

      <section aria-labelledby="ideas-title" className="mt-12">
        <h2 id="ideas-title" className="eyebrow">Ou demande autre chose</h2>
        <ul className="mt-2 grid border-t border-line sm:grid-cols-2 sm:gap-x-6">
          {IDEAS.map(([Icon, label, prompt]) => (
            <li key={label} className="border-b border-line">
              <button onClick={() => onPick(prompt)}
                className="group flex min-h-[3.25rem] w-full items-center gap-3 rounded-sm text-left text-sm font-medium transition-colors duration-fast hover:text-accent-ink">
                <Icon size={18} className="shrink-0 text-muted transition-colors duration-fast group-hover:text-accent-ink" aria-hidden="true" />
                <span className="flex-1">{label}</span>
                <ChevronRight size={16} className="text-muted transition-transform duration-fast group-hover:translate-x-0.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
