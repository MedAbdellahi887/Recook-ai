import { useRef, useState } from "react";
import { Check, Moon, Sun, Trash2 } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { API_URL, isDemo } from "../services/chatService";
import { LANGUES, REGIMES, USTENSILES, regimeLabel } from "../utils/helpers";

/* Groupe radio accessible (flèches, Début/Fin), à la place d'un <select> natif. */
function RadioChips({ label, options, value, onChange, render = (o) => o }) {
  const refs = useRef([]);
  const idx = Math.max(0, options.indexOf(value));
  const move = (e) => {
    const n = options.length;
    const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    let next = k ? (idx + k + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (next === null) return;
    e.preventDefault();
    onChange(options[next]);
    refs.current[next]?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2" onKeyDown={move}>
      {options.map((o, i) => (
        <button key={o} ref={(el) => (refs.current[i] = el)} type="button" role="radio" aria-checked={o === value}
          tabIndex={i === idx ? 0 : -1} onClick={() => onChange(o)} className="chip">
          {o === value && <Check size={14} strokeWidth={2.5} aria-hidden="true" />}{render(o)}
        </button>
      ))}
    </div>
  );
}

const Row = ({ title, hint, children, id }) => (
  <div className="grid gap-3 border-b border-line py-6 last:border-0 md:grid-cols-[13rem_1fr] md:gap-8">
    <div>
      <p id={id} className="text-sm font-semibold">{title}</p>
      {hint && <p className="mt-1 text-sm leading-relaxed text-muted">{hint}</p>}
    </div>
    <div className="min-w-0">{children}</div>
  </div>
);

export default function Settings({ chat }) {
  const { settings: s, updateSettings: up } = chat;
  const { theme, setTheme } = useTheme();
  const [confirm, setConfirm] = useState(false);
  const toggleU = (u) => up({ ustensiles: s.ustensiles.includes(u) ? s.ustensiles.filter((x) => x !== u) : [...s.ustensiles, u] });

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl px-4 pb-12 pt-8 sm:pt-12">
        <h1 className="font-display text-4xl font-semibold tracking-tight">Paramètres</h1>
        <p className="mt-2 text-sm text-muted">Tes choix sont enregistrés automatiquement et utilisés pour chaque recette.</p>

        <section aria-labelledby="sec-cuisine" className="mt-8">
          <h2 id="sec-cuisine" className="eyebrow border-b border-line pb-3">Ta cuisine</h2>
          <Row title="Prénom" hint="Pour te saluer sur l'accueil.">
            <label htmlFor="name" className="sr-only">Prénom</label>
            <input id="name" className="input max-w-xs" maxLength={24} value={s.name} onChange={(e) => up({ name: e.target.value })} />
          </Row>
          <Row title="Régime ou préférence" hint="ReCook évite ce qui ne te convient pas.">
            <RadioChips label="Régime ou préférence" options={REGIMES} value={s.regime} onChange={(regime) => up({ regime })} render={regimeLabel} />
          </Row>
          <Row title="Temps maximum" hint="Préparation et cuisson comprises.">
            <div className="flex items-center gap-4">
              <label htmlFor="temps" className="sr-only">Temps maximum en minutes</label>
              <input id="temps" type="range" min={10} max={90} step={5} value={s.tempsMax} onChange={(e) => up({ tempsMax: +e.target.value })}
                aria-valuetext={`${s.tempsMax} minutes`} className="h-2 flex-1 cursor-pointer accent-accent" />
              <output htmlFor="temps" className="w-16 text-right text-sm font-semibold tabular-nums">{s.tempsMax} min</output>
            </div>
          </Row>
          <Row title="Matériel disponible" hint="Seules ces recettes te seront proposées." id="lbl-tools">
            <div role="group" aria-labelledby="lbl-tools" className="flex flex-wrap gap-2">
              {USTENSILES.map((u) => (
                <button key={u} type="button" className="chip" aria-pressed={s.ustensiles.includes(u)} onClick={() => toggleU(u)}>
                  {s.ustensiles.includes(u) && <Check size={14} strokeWidth={2.5} aria-hidden="true" />}{u}
                </button>
              ))}
            </div>
          </Row>
          <Row title="Langue des réponses">
            <RadioChips label="Langue des réponses" options={LANGUES} value={s.langue} onChange={(langue) => up({ langue })} />
          </Row>
        </section>

        <section aria-labelledby="sec-app" className="mt-10">
          <h2 id="sec-app" className="eyebrow border-b border-line pb-3">Application</h2>
          <Row title="Apparence">
            <RadioChips label="Apparence" options={["light", "dark"]} value={theme} onChange={setTheme}
              render={(o) => (o === "light" ? <><Sun size={16} aria-hidden="true" />Clair</> : <><Moon size={16} aria-hidden="true" />Sombre</>)} />
          </Row>
          <Row title="Serveur" hint={isDemo ? "Aucun serveur configuré : mode démonstration." : undefined}>
            <p className="break-all font-mono text-sm text-muted">{isDemo ? "Non configuré" : API_URL || "Même domaine que le site"}</p>
          </Row>
          <Row title="Effacer mes données" hint="Supprime toutes les conversations et tous les favoris de cet appareil.">
            {!confirm ? (
              <button className="btn-danger-quiet" onClick={() => setConfirm(true)}><Trash2 size={16} aria-hidden="true" />Effacer mes données</button>
            ) : (
              <div className="rounded-md border border-danger/40 bg-danger-soft p-4" role="alertdialog" aria-labelledby="del-q">
                <p id="del-q" className="text-sm font-semibold">Tout effacer ? Cette action est définitive.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button className="btn-danger" autoFocus onClick={() => { chat.clearAll(); setConfirm(false); }}>
                    <Trash2 size={16} aria-hidden="true" />Oui, tout effacer
                  </button>
                  <button className="btn-quiet" onClick={() => setConfirm(false)}>Annuler</button>
                </div>
              </div>
            )}
          </Row>
        </section>
      </div>
    </div>
  );
}
