import { useCallback, useEffect, useRef, useState } from "react";
import { sendMessage } from "../services/chatService";
import { DEFAULT_SETTINGS, makeThumb, uid } from "../utils/helpers";

// Sauvegarde dans le navigateur. Les photos ne sont gardées qu'en miniature ;
// si le stockage est plein, on réessaie sans photos puis on prévient l'utilisateur.
const lightConvs = (cs, keepThumbs = true) =>
  cs.map((c) => ({ ...c, messages: c.messages.map(({ image, thumb, ...m }) => ({ ...m, ...(keepThumbs && (thumb || image) ? { thumb: thumb || null } : {}) })) }));

function useLocalState(key, init, { serialize = (v) => v, fallback, onFull } = {}) {
  const [v, setV] = useState(() => { try { return JSON.parse(localStorage.getItem(key)) ?? init; } catch { return init; } });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(serialize(v))); }
    catch {
      try { if (!fallback) throw 0; localStorage.setItem(key, JSON.stringify(fallback(v))); onFull?.(false); }
      catch { onFull?.(true); }
    }
  }, [key, v]); // eslint-disable-line react-hooks/exhaustive-deps
  return [v, setV];
}

export function useChat() {
  const [toasts, setToasts] = useState([]);
  const warned = useRef(false);
  const notify = useCallback((text, type = "info", action) => {
    const id = uid();
    setToasts((t) => [...t, { id, text, type, action }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), action ? 6000 : 3000);
  }, []);
  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const onFull = (lost) => {
    if (warned.current) return;
    warned.current = true;
    notify(lost ? "Stockage du navigateur plein : les nouvelles conversations ne seront pas gardées. Supprime d'anciennes conversations."
      : "Stockage presque plein : les photos ne sont plus gardées dans l'historique.", "error");
  };
  const [conversations, setConversations] = useLocalState("rc_convs", [],
    { serialize: (cs) => lightConvs(cs), fallback: (cs) => lightConvs(cs, false), onFull });
  const [favorites, setFavorites] = useLocalState("rc_favs", []);
  const [settings, setSettings] = useLocalState("rc_settings", DEFAULT_SETTINGS);
  const [activeId, setActiveId] = useState(null);
  const [loadingId, setLoadingId] = useState(null);
  const ctrl = useRef(null);
  const active = conversations.find((c) => c.id === activeId) || null;

  const setMessages = (id, messages) => setConversations((cs) => cs.map((c) => (c.id === id ? { ...c, messages } : c)));

  const ask = async (id, history) => {
    setLoadingId(id);
    ctrl.current = new AbortController();
    let msg;
    try { msg = { id: uid(), role: "assistant", ts: Date.now(), ...(await sendMessage({ messages: history, settings, signal: ctrl.current.signal })) }; }
    catch (e) {
      msg = e.kind === "stopped"
        ? { id: uid(), role: "assistant", ts: Date.now(), type: "stopped", content: "Réponse arrêtée." }
        : { id: uid(), role: "assistant", ts: Date.now(), type: "error", content: e.message };
    }
    ctrl.current = null;
    setLoadingId(null);
    setMessages(id, [...history, msg]);
  };

  const send = async (text = "", image = null) => {
    if (loadingId || (!text.trim() && !image)) return;
    const userMsg = { id: uid(), role: "user", text: text.trim(), image, thumb: image ? await makeThumb(image) : undefined };
    let id = activeId, history;
    if (id && active) {
      history = [...active.messages, userMsg];
      setMessages(id, history);
    } else {
      id = uid(); history = [userMsg];
      setConversations((cs) => [{ id, title: text.trim().slice(0, 40) || "Photo d'ingrédients", messages: history, createdAt: Date.now() }, ...cs]);
      setActiveId(id);
    }
    await ask(id, history);
  };

  const regenerate = () => {
    if (!active || loadingId) return;
    const h = [...active.messages];
    while (h.length && h[h.length - 1].role === "assistant") h.pop();
    if (!h.length) return;
    setMessages(active.id, h);
    ask(active.id, h);
  };

  const deleteChat = (id) => {
    const idx = conversations.findIndex((c) => c.id === id);
    const removed = conversations[idx];
    if (!removed) return;
    setConversations((cs) => cs.filter((c) => c.id !== id));
    if (id === activeId) setActiveId(null);
    notify("Conversation supprimée", "info", {
      label: "Annuler",
      run: () => setConversations((cs) => (cs.some((c) => c.id === id) ? cs : [...cs.slice(0, idx), removed, ...cs.slice(idx)])),
    });
  };

  const toggleFavorite = (r) => {
    const was = favorites.some((f) => f.title === r.title);
    setFavorites((f) => (was ? f.filter((x) => x.title !== r.title) : [{ ...r }, ...f]));
    notify(was ? "Retirée des favoris" : "Ajoutée aux favoris");
  };

  const copy = async (text) => {
    try { await navigator.clipboard.writeText(text); notify("Copié dans le presse-papiers"); }
    catch { notify("Copie impossible", "error"); }
  };

  return {
    conversations, favorites, settings, active, activeId, toasts, notify, dismiss, send,
    stop: () => ctrl.current?.abort(), regenerate, deleteChat, toggleFavorite, copy,
    busy: loadingId !== null, loading: loadingId !== null && loadingId === activeId,
    isFavorite: (r) => favorites.some((f) => f.title === r.title),
    openChat: setActiveId, newChat: () => setActiveId(null),
    resetChat: () => { if (active) { setMessages(active.id, []); notify("Conversation recommencée"); } },
    updateSettings: (patch) => setSettings((s) => ({ ...s, ...patch })),
    clearAll: () => { setConversations([]); setFavorites([]); setActiveId(null); notify("Données effacées"); },
  };
}
