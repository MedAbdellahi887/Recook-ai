import { useCallback, useEffect, useState } from "react";
import { sendMessage } from "../services/chatService";
import { DEFAULT_SETTINGS, uid } from "../utils/helpers";

function useLocalState(key, init) {
  const [v, setV] = useState(() => { try { return JSON.parse(localStorage.getItem(key)) ?? init; } catch { return init; } });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* quota */ } }, [key, v]);
  return [v, setV];
}

export function useChat() {
  const [conversations, setConversations] = useLocalState("rc_convs", []);
  const [favorites, setFavorites] = useLocalState("rc_favs", []);
  const [settings, setSettings] = useLocalState("rc_settings", DEFAULT_SETTINGS);
  const [activeId, setActiveId] = useState(null);
  const [loadingId, setLoadingId] = useState(null);
  const [toasts, setToasts] = useState([]);
  const active = conversations.find((c) => c.id === activeId) || null;

  const notify = useCallback((text, type = "info") => {
    const id = uid();
    setToasts((t) => [...t, { id, text, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3000);
  }, []);

  const setMessages = (id, messages) => setConversations((cs) => cs.map((c) => (c.id === id ? { ...c, messages } : c)));

  const ask = async (id, history) => {
    setLoadingId(id);
    let msg;
    try { msg = { id: uid(), role: "assistant", ts: Date.now(), ...(await sendMessage({ messages: history, settings })) }; }
    catch (e) { msg = { id: uid(), role: "assistant", ts: Date.now(), type: "error", content: e.message }; }
    setLoadingId(null);
    setMessages(id, [...history, msg]);
  };

  const send = async (text = "", image = null) => {
    if (loadingId || (!text.trim() && !image)) return;
    const userMsg = { id: uid(), role: "user", text: text.trim(), image };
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
    setConversations((cs) => cs.filter((c) => c.id !== id));
    if (id === activeId) setActiveId(null);
    notify("Conversation supprimée");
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
    conversations, favorites, settings, active, activeId, toasts, notify, send, regenerate, deleteChat, toggleFavorite, copy,
    busy: loadingId !== null, loading: loadingId !== null && loadingId === activeId,
    isFavorite: (r) => favorites.some((f) => f.title === r.title),
    openChat: setActiveId, newChat: () => setActiveId(null),
    resetChat: () => { if (active) { setMessages(active.id, []); notify("Conversation recommencée"); } },
    updateSettings: (patch) => setSettings((s) => ({ ...s, ...patch })),
    clearAll: () => { setConversations([]); setFavorites([]); setActiveId(null); notify("Données effacées"); },
  };
}
