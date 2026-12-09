import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, CircleAlert, Copy, RefreshCw } from "lucide-react";
import RecipeCard from "./RecipeCard";
import { BotAvatar } from "./LoadingIndicator";
import { useStreamIn } from "./Motion";
import { messageToText } from "../utils/helpers";

/* Rendu léger : paragraphes, listes, gras. En mode « stream », chaque mot apparaît à son tour. */
function Rich({ text, stream }) {
  const on = useStreamIn(stream);
  const total = text.split(/\s+/).length;
  const gap = Math.min(18, 1400 / Math.max(total, 1));
  let n = 0;
  const words = (s) =>
    s.split(/(\s+)/).map((w, i) => {
      if (!stream || !w.trim()) return w;
      const d = n++ * gap;
      return <span key={i} className={`t-stream-w ${on ? "is-in" : ""}`} style={{ transitionDelay: `${d}ms` }}>{w}</span>;
    });
  const inline = (s) => s.split("**").map((p, j) => (j % 2 ? <strong key={j} className="font-semibold">{words(p)}</strong> : <span key={j}>{words(p)}</span>));

  const out = [];
  let list = null;
  text.split("\n").forEach((raw, i) => {
    const l = raw.trim();
    const ul = /^[-*•]\s+/.test(l), ol = /^\d+[.)]\s+/.test(l);
    if (!l) { list = null; return; }
    if (ul || ol) {
      const kind = ul ? "ul" : "ol";
      if (!list || list.kind !== kind) { list = { kind, items: [] }; out.push(list); }
      list.items.push(inline(l.replace(/^([-*•]|\d+[.)])\s+/, "")));
      return;
    }
    list = null;
    const h = /^#{1,4}\s+/.test(l);
    out.push(h ? <p key={i} dir="auto" className="font-semibold">{inline(l.replace(/^#+\s+/, ""))}</p> : <p key={i} dir="auto">{inline(l)}</p>);
  });
  return out.map((b, i) => {
    if (!b.kind) return b;
    const Tag = b.kind;
    return (
      <Tag key={`l${i}`} dir="auto" className={`space-y-1.5 pl-5 ${Tag === "ul" ? "list-disc" : "list-decimal"} marker:text-muted`}>
        {b.items.map((it, j) => <li key={j} className="pl-1">{it}</li>)}
      </Tag>
    );
  });
}

const action = "inline-flex min-h-[2rem] items-center gap-1.5 rounded-sm px-2 text-xs font-medium text-muted transition-colors duration-fast hover:bg-sunken hover:text-ink disabled:opacity-40";

export default function ChatMessage({ msg, isLast, isFav, onFav, onCopy, onRetry, busy, notify }) {
  const [copied, setCopied] = useState(false);
  const isUser = msg.role === "user";
  const fresh = isLast && !!msg.ts && Date.now() - msg.ts < 4000;
  const copy = () => { onCopy(messageToText(msg)); setCopied(true); setTimeout(() => setCopied(false), 1500); };

  if (isUser) {
    return (
      <motion.div layout="position" initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} style={{ originX: 1, originY: 1 }} className="flex justify-end">
        <div className="max-w-[85%] rounded-lg rounded-br-sm bg-sunken px-4 py-2.5 text-[0.9375rem] leading-relaxed">
          {(msg.image || msg.thumb) && <img src={msg.image || msg.thumb} alt="Photo jointe" className={`mb-2 rounded-md ${msg.image ? "max-h-56" : "max-h-32"}`} />}
          {msg.text && <p dir="auto" className="whitespace-pre-wrap break-words">{msg.text}</p>}
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }} className="flex gap-3">
      <div className="hidden pt-0.5 sm:block"><BotAvatar /></div>
      <div className="min-w-0 flex-1">
        {msg.type === "stopped" ? (
          <div className="flex flex-wrap items-center gap-3 pt-1 text-sm text-muted">
            <span>Réponse arrêtée.</span>
            {isLast && <button className="btn-quiet" onClick={onRetry} disabled={busy}><RefreshCw size={16} aria-hidden="true" />Relancer</button>}
          </div>
        ) : msg.type === "recipe" ? <RecipeCard recipe={msg} isFav={isFav} onFav={() => onFav(msg)} fresh={fresh} notify={notify} />
          : msg.type === "error" ? (
            <motion.div className="flex items-start gap-3 rounded-md border border-danger/40 bg-danger-soft p-4 text-sm" role="alert"
              initial={fresh ? { x: 0 } : false} animate={fresh ? { x: [0, -6, 6, -4, 4, 0] } : {}} transition={{ duration: 0.4 }}>
              <CircleAlert size={18} className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />
              <div className="flex-1 space-y-3">
                <p><span className="font-semibold">Pas de réponse. </span>{msg.content}</p>
                {isLast && <button className="btn-quiet" onClick={onRetry} disabled={busy}><RefreshCw size={16} aria-hidden="true" />Réessayer</button>}
              </div>
            </motion.div>
          ) : <div className="space-y-3 pt-1 text-[0.9375rem] leading-relaxed"><Rich text={msg.content} stream={fresh} /></div>}

        {msg.type !== "error" && msg.type !== "stopped" && (
          <motion.div className="-ml-2 mt-2 flex flex-wrap items-center gap-0.5"
            initial={fresh ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ delay: fresh ? 0.5 : 0 }}>
            <button className={action} onClick={copy} aria-live="polite">
              <span className="relative grid h-3.5 w-3.5 place-items-center">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span key={copied ? "ok" : "copy"} initial={{ opacity: 0, scale: 0.5, filter: "blur(2px)" }} // ds-allow-hardcode: framer littéral (= --blur-small)
                    animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }} exit={{ opacity: 0, scale: 0.5 }} transition={{ duration: 0.2 }}>
                    {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                  </motion.span>
                </AnimatePresence>
              </span>
              {copied ? "Copié" : "Copier"}
            </button>
            {isLast && (
              <button className={`${action} group`} onClick={onRetry} disabled={busy}>
                <RefreshCw size={14} aria-hidden="true" className="transition-transform duration-base group-hover:rotate-180" />Autre proposition
              </button>
            )}
            {msg.demo && <span className="ml-1 rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent-ink">Exemple de démonstration</span>}
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
