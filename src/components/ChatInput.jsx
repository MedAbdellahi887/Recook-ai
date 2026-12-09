import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, ImagePlus, RotateCcw, Square, X } from "lucide-react";
import { fileToDataUrl } from "../utils/helpers";
import { MAX_CHARS } from "../services/chatService";

export default function ChatInput({ onSend, busy, onStop, onReset, onError }) {
  const [text, setText] = useState("");
  const [image, setImage] = useState(null);
  const [shots, setShots] = useState(0);
  const ta = useRef(null);
  const canSend = !busy && (text.trim() || image);

  useEffect(() => { const el = ta.current; el.style.height = "auto"; el.style.height = Math.min(el.scrollHeight, 200) + "px"; }, [text]);

  const submit = () => { if (!canSend) return; setShots((n) => n + 1); onSend(text, image); setText(""); setImage(null); ta.current.focus(); };
  const onKey = (e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); } };
  const pick = async (e) => {
    const f = e.target.files?.[0]; e.target.value = "";
    if (!f) return;
    if (!f.type.startsWith("image/")) return onError("Choisissez un fichier image.");
    try { setImage(await fileToDataUrl(f)); } catch (err) { onError(err.message); }
  };

  return (
    <div className="bg-gradient-to-t from-bg via-bg to-bg/0 px-3 pb-3 pt-2 sm:px-4 sm:pb-4">
      <div className="mx-auto max-w-3xl">
        <div className="surface shadow-pop transition-colors duration-fast focus-within:border-muted">
          {image && (
            <motion.div initial={{ opacity: 0, scale: 0.9, y: 6 }} animate={{ opacity: 1, scale: 1, y: 0 }} className="relative m-2 mb-0 inline-block">
              <img src={image} alt="Photo jointe" className="h-20 rounded-md border border-line object-cover" />
              <button onClick={() => setImage(null)} aria-label="Retirer la photo"
                className="absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full bg-inverse text-inverse-fg transition-transform duration-fast hover:scale-105">
                <X size={14} />
              </button>
            </motion.div>
          )}
          <label htmlFor="composer" className="sr-only">Votre message</label>
          <textarea id="composer" ref={ta} rows={1} value={text} dir="auto" maxLength={MAX_CHARS} onChange={(e) => setText(e.target.value)} onKeyDown={onKey}
            placeholder={busy ? "ReCook prépare sa réponse..." : "Liste tes ingrédients ou pose une question..."}
            className="block max-h-[12.5rem] min-h-[3rem] w-full resize-none bg-transparent px-4 pt-3.5 text-[0.9375rem] leading-relaxed outline-none placeholder:text-muted" />
          <div className="flex items-center gap-1 p-2 pt-0">
            <label className="icon-btn cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-accent" title="Joindre une photo d'ingrédients">
              <ImagePlus size={19} aria-hidden="true" /><span className="sr-only">Joindre une photo d'ingrédients</span>
              <input type="file" accept="image/*" className="sr-only" onChange={pick} />
            </label>
            {onReset && (
              <button className="icon-btn" onClick={onReset} disabled={busy} title="Recommencer la conversation" aria-label="Recommencer la conversation">
                <RotateCcw size={18} />
              </button>
            )}
            <span className="ml-auto hidden pr-2 text-xs text-muted sm:inline"><kbd className="font-sans">/</kbd> pour écrire · Maj + Entrée : nouvelle ligne</span>
            {text.length > MAX_CHARS - 300 && <span className="pr-1 text-xs tabular-nums text-muted" aria-live="polite">{text.length}/{MAX_CHARS}</span>}
            {busy && onStop ? (
              <motion.button onClick={onStop} aria-label="Arrêter la réponse" title="Arrêter la réponse"
                initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                className="grid h-10 w-10 place-items-center rounded-md bg-inverse text-inverse-fg transition-transform duration-fast hover:scale-105 active:scale-95 max-sm:ml-auto">
                <Square size={14} fill="currentColor" />
              </motion.button>
            ) : (
            <button onClick={submit} disabled={!canSend} aria-label="Envoyer"
              className="relative grid h-10 w-10 place-items-center overflow-hidden rounded-md bg-accent text-accent-fg transition-colors duration-fast hover:bg-accent-hover active:scale-95 disabled:bg-line disabled:text-muted max-sm:ml-auto">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={shots} initial={{ y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -22, opacity: 0 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
                  <ArrowUp size={20} strokeWidth={2.25} />
                </motion.span>
              </AnimatePresence>
            </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
