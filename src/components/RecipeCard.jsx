import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Lightbulb, Minus, Pause, Play, Plus, RotateCcw, Timer } from "lucide-react";
import { CheckMark, LikeButton } from "./Motion";
import { chime, fmtClock, parseServings, scaleIngredient, stepMinutes } from "../utils/helpers";

const EASE = [0.22, 1, 0.36, 1];

const Meta = ({ label, children }) => (
  <div className="min-w-0 px-4 first:pl-0">
    <dt className="text-xs text-muted">{label}</dt>
    <dd className="mt-0.5 text-sm font-semibold tabular-nums">{children}</dd>
  </div>
);

/* Minuteur d'une étape : démarrer, mettre en pause, reprendre, réinitialiser. */
function StepTimer({ minutes, label, notify }) {
  const total = minutes * 60;
  const [left, setLeft] = useState(total);
  const [run, setRun] = useState(false);
  useEffect(() => {
    if (!run) return;
    const id = setInterval(() => setLeft((l) => {
      if (l <= 1) {
        clearInterval(id); setRun(false); chime();
        notify?.(`Minuteur terminé : ${label}`);
        return 0;
      }
      return l - 1;
    }), 1000);
    return () => clearInterval(id);
  }, [run, label, notify]);

  const done = left === 0, started = left !== total;
  const pct = 1 - left / total;
  return (
    <span className="mt-2 inline-flex items-center gap-1">
      <button type="button" onClick={(e) => { e.stopPropagation(); if (done) { setLeft(total); setRun(true); } else setRun((r) => !r); }}
        aria-label={run ? `Mettre en pause le minuteur (${fmtClock(left)} restantes)` : done ? "Relancer le minuteur" : `Lancer un minuteur de ${minutes} min`}
        className={`relative inline-flex min-h-[2rem] items-center gap-1.5 overflow-hidden rounded-full border px-3 text-xs font-semibold tabular-nums transition-colors duration-fast ${
          run ? "t-timer-run border-accent bg-accent text-accent-fg" : done ? "border-success/50 text-success" : "border-line bg-surface text-ink hover:border-muted"}`}>
        {run && <span className="absolute inset-y-0 left-0 bg-accent-hover/60 transition-[width] duration-1000 ease-linear" style={{ width: `${pct * 100}%` }} aria-hidden="true" />}
        <span className="relative flex items-center gap-1.5">
          {run ? <Pause size={13} aria-hidden="true" /> : started && !done ? <Play size={13} aria-hidden="true" /> : <Timer size={13} aria-hidden="true" />}
          {done ? "Terminé" : started ? fmtClock(left) : `${minutes} min`}
        </span>
      </button>
      {started && !run && (
        <button type="button" onClick={(e) => { e.stopPropagation(); setLeft(total); }} aria-label="Réinitialiser le minuteur"
          className="grid h-8 w-8 place-items-center rounded-full text-muted transition-colors duration-fast hover:bg-sunken hover:text-ink">
          <RotateCcw size={13} />
        </button>
      )}
    </span>
  );
}

export default function RecipeCard({ recipe: r, isFav, onFav, inList = false, fresh = false, notify }) {
  const base = parseServings(r.servings);
  const [people, setPeople] = useState(base || 0);
  const [have, setHave] = useState({});
  const [done, setDone] = useState({});
  const factor = base ? people / base : 1;
  const nHave = Object.values(have).filter(Boolean).length;
  const nDone = Object.values(done).filter(Boolean).length;
  const finished = nDone === r.steps.length;

  const reveal = (i) => (fresh ? { initial: { opacity: 0, y: 10, filter: "blur(3px)" }, animate: { opacity: 1, y: 0, filter: "blur(0px)" }, transition: { duration: 0.45, delay: 0.08 * i, ease: EASE } } : {}); // ds-allow-hardcode: framer-motion interpole des valeurs littérales (= --blur-medium)

  return (
    <article dir="auto" className="surface overflow-hidden">
      <motion.header className="p-5 sm:p-6" {...reveal(0)}>
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            {inList ? (
              r.description && <p className="max-w-[60ch] text-sm leading-relaxed text-muted">{r.description}</p>
            ) : (
              <>
                <p className="eyebrow">Recette</p>
                <h3 className="mt-1.5 font-display text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">{r.title}</h3>
              </>
            )}
          </div>
          <LikeButton liked={isFav} onToggle={onFav} />
        </div>
        {!inList && r.description && <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-muted">{r.description}</p>}
        <dl className="mt-5 flex flex-wrap items-end gap-y-3 divide-x divide-line">
          {r.prep_time && <Meta label="Préparation">{r.prep_time}</Meta>}
          {r.cook_time && <Meta label="Cuisson">{r.cook_time}</Meta>}
          <Meta label="Portions">
            {base ? (
              <span className="-my-1 inline-flex items-center gap-1">
                <button type="button" className="grid h-7 w-7 place-items-center rounded-full border border-line text-muted transition-colors duration-fast hover:border-muted hover:text-ink disabled:opacity-40"
                  onClick={() => setPeople((p) => Math.max(1, p - 1))} disabled={people <= 1} aria-label="Une portion de moins"><Minus size={13} /></button>
                <span className="relative inline-grid w-6 place-items-center overflow-hidden" aria-live="polite">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span key={people} initial={{ y: 10, opacity: 0, filter: "blur(2px)" }} animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
                      exit={{ y: -10, opacity: 0, filter: "blur(2px)" }} transition={{ duration: 0.25, ease: EASE }}>{people}</motion.span>
                  </AnimatePresence>
                </span>
                <button type="button" className="grid h-7 w-7 place-items-center rounded-full border border-line text-muted transition-colors duration-fast hover:border-muted hover:text-ink disabled:opacity-40"
                  onClick={() => setPeople((p) => Math.min(20, p + 1))} disabled={people >= 20} aria-label="Une portion de plus"><Plus size={13} /></button>
              </span>
            ) : r.servings}
          </Meta>
        </dl>
        <AnimatePresence>
          {base && people !== base && (
            <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden text-xs text-muted">
              <span className="block pt-2">Quantités recalculées pour {people} personne{people > 1 ? "s" : ""}. <button className="font-medium text-accent-ink underline underline-offset-2" onClick={() => setPeople(base)}>Revenir à {base}</button></span>
            </motion.p>
          )}
        </AnimatePresence>
      </motion.header>

      <div className="grid gap-8 border-t border-line p-5 sm:p-6 md:grid-cols-5">
        <motion.section className="md:col-span-2" aria-label="Ingrédients" {...reveal(1)}>
          <div className="mb-3 flex items-baseline justify-between">
            <h4 className="font-semibold">Ingrédients</h4>
            <span className="text-xs tabular-nums text-muted">{nHave}/{r.ingredients.length} prêts</span>
          </div>
          <ul className="space-y-0.5">
            {r.ingredients.map((ing, i) => {
              const text = scaleIngredient(ing, factor);
              return (
                <li key={i}>
                  <button type="button" role="checkbox" aria-checked={!!have[i]} onClick={() => setHave((d) => ({ ...d, [i]: !d[i] }))}
                    className="group flex w-full items-start gap-3 rounded-sm py-1.5 text-left text-sm leading-snug">
                    <span aria-hidden="true" style={{ "--check-len": 12 }}
                      className={`t-check mt-px grid h-[1.125rem] w-[1.125rem] shrink-0 place-items-center rounded-[0.3rem] border text-accent-fg ${
                        have[i] ? "border-accent bg-accent" : "border-muted/60 group-hover:border-ink"}`} aria-checked={!!have[i]}>
                      <CheckMark />
                    </span>
                    <span className={`transition-colors duration-fast ${have[i] ? "text-muted line-through decoration-line" : ""}`}>
                      {text !== ing ? <motion.span key={text} initial={{ opacity: 0.3 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>{text}</motion.span> : text}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </motion.section>

        <motion.section className="md:col-span-3" aria-label="Préparation" {...reveal(2)}>
          <div className="mb-3 flex items-baseline justify-between">
            <h4 className="font-semibold">Préparation</h4>
            <span className="text-xs tabular-nums text-muted">{nDone}/{r.steps.length} étapes</span>
          </div>
          <div className="mb-3 h-1 overflow-hidden rounded-full bg-sunken" aria-hidden="true">
            <motion.div className="h-full rounded-full bg-accent" initial={false} animate={{ width: `${(nDone / r.steps.length) * 100}%` }} transition={{ duration: 0.4, ease: EASE }} />
          </div>
          <ol className="space-y-1">
            {r.steps.map((s, i) => {
              const min = stepMinutes(s);
              return (
                <li key={i} className={`-mx-2 rounded-md p-2 transition-colors duration-fast ${done[i] ? "" : "hover:bg-sunken"}`}>
                  <div className="flex gap-3">
                    <button type="button" onClick={() => setDone((d) => ({ ...d, [i]: !d[i] }))} aria-pressed={!!done[i]}
                      aria-label={`Étape ${i + 1} ${done[i] ? "faite" : "à faire"}`}
                      className={`t-check grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums ${
                        done[i] ? "bg-accent text-accent-fg" : "border border-line bg-surface text-ink hover:border-muted"}`} style={{ "--check-len": 12 }}>
                      {done[i] ? <CheckMark size={13} /> : i + 1}
                    </button>
                    <div className="min-w-0 flex-1 pt-1">
                      <p onClick={() => setDone((d) => ({ ...d, [i]: !d[i] }))}
                        className={`cursor-pointer text-sm leading-relaxed transition-colors duration-base ${done[i] ? "text-muted" : ""}`}>{s}</p>
                      {min && !done[i] && <StepTimer minutes={min} label={`étape ${i + 1}`} notify={notify} />}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="mt-2 text-xs text-muted">Touche une étape pour la cocher. Les durées lancent un minuteur.</p>
        </motion.section>
      </div>

      <AnimatePresence>
        {finished && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.4, ease: EASE }} className="overflow-hidden">
            <div className="mx-5 mb-5 flex flex-wrap items-center gap-4 rounded-md bg-accent-soft p-4 sm:mx-6" role="status">
              <motion.span initial={{ scale: 0.4, rotate: -30, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }}
                transition={{ type: "spring", stiffness: 380, damping: 14, delay: 0.1 }}
                className="grid h-10 w-10 place-items-center rounded-full bg-accent text-accent-fg">
                <svg width="20" height="20" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                  <motion.path d="M2.5 6.2 5 8.5l4.5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
                    initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, delay: 0.3, ease: EASE }} />
                </svg>
              </motion.span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg font-semibold text-accent-ink">Bon appétit !</p>
                <p className="text-sm text-ink">Toutes les étapes sont faites.</p>
              </div>
              {!isFav && <button className="btn-primary" onClick={onFav}>Garder en favori</button>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {r.tips && (
        <motion.aside className="mx-5 mb-5 flex gap-3 rounded-md border border-line bg-sunken p-4 text-sm leading-relaxed sm:mx-6 sm:mb-6" {...reveal(3)}>
          <Lightbulb className="mt-0.5 shrink-0 text-accent-ink" size={18} aria-hidden="true" />
          <p><strong className="font-semibold">Astuce du chef : </strong>{r.tips}</p>
        </motion.aside>
      )}
    </article>
  );
}
