import { messageToText } from "../utils/helpers";

const RAW_URL = (import.meta.env.VITE_API_URL || "").trim();
// "/" = backend sur le même domaine (déploiement Vercel). Vide = mode démonstration.
export const API_URL = RAW_URL.replace(/\/$/, "");
export const isDemo = !RAW_URL;
const TIMEOUT_MS = 60000;

export class ChatError extends Error {
  constructor(message, kind) { super(message); this.kind = kind; }
}

const DEMO_REPLY = {
  type: "recipe", demo: true,
  title: "Omelette aux tomates (exemple)",
  description: "Réponse de démonstration : le backend n'est pas connecté.",
  prep_time: "5 min", cook_time: "8 min", servings: "2",
  ingredients: ["4 œufs", "2 tomates", "1 petit oignon", "1 c. à soupe d'huile", "Sel, poivre"],
  steps: ["Émincez l'oignon et coupez les tomates en dés.", "Faites revenir l'oignon 2 min, ajoutez les tomates 3 min.", "Battez les œufs, versez-les dans la poêle et cuisez 3 min.", "Pliez l'omelette et servez chaud."],
  tips: "Utilisez des tomates un peu trop mûres : c'est idéal contre le gaspillage.",
};

const str = (v) => (typeof v === "string" && v.trim() ? v.trim() : typeof v === "number" ? String(v) : "");
const list = (v) => (Array.isArray(v) ? v.map(String).filter(Boolean) : []);

function normalize(r) {
  if (typeof r === "string") r = { type: "text", content: r };
  if (r?.type === "recipe" && list(r.ingredients).length && list(r.steps).length)
    return { type: "recipe", title: str(r.title), description: r.description || "", prep_time: str(r.prep_time),
      cook_time: str(r.cook_time), servings: str(r.servings), ingredients: list(r.ingredients), steps: list(r.steps), tips: r.tips || "" };
  const content = (r?.content || "").trim();
  if (!content) throw new ChatError("Le serveur a renvoyé une réponse vide.", "empty");
  return { type: "text", content };
}

export async function checkHealth() {
  if (isDemo) return false;
  try { return (await fetch(`${API_URL}/api/health`)).ok; } catch { return false; }
}

export const MAX_CHARS = 4000;  // = limite du serveur
const HISTORY_SENT = 12;          // messages envoyés (le serveur n'en garde pas plus)

const wait = (ms, signal) => new Promise((resolve, reject) => {
  const t = setTimeout(resolve, ms);
  signal?.addEventListener("abort", () => { clearTimeout(t); reject(new ChatError("stopped", "stopped")); }, { once: true });
});

export async function sendMessage({ messages, settings, signal }) {
  if (isDemo) {
    await wait(1200, signal);
    return DEMO_REPLY;
  }
  const ctrl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; ctrl.abort(); }, TIMEOUT_MS);
  const stop = () => ctrl.abort();
  signal?.addEventListener("abort", stop, { once: true });
  const { langue, regime, tempsMax, ustensiles } = settings;
  const history = messages.filter((m) => m.type !== "error" && m.type !== "stopped").slice(-HISTORY_SENT);
  try {
    const res = await fetch(`${API_URL}/api/chat`, {
      method: "POST", signal: ctrl.signal, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        // Seule la photo du dernier message est utile au modèle : on n'envoie pas les autres.
        messages: history.map((m, i) => ({
          role: m.role,
          content: messageToText(m).slice(0, MAX_CHARS),
          image: i === history.length - 1 && m.role === "user" && m.image ? m.image : undefined,
        })),
        settings: { langue, regime, tempsMax, ustensiles },
      }),
    });
    if (!res.ok) {
      let detail = "";
      try { detail = String((await res.json()).detail || ""); } catch { /* corps non JSON */ }
      if (/too_many_requests_ip/.test(detail)) throw new ChatError("Tu as envoyé beaucoup de demandes d'un coup. Attends une minute, puis réessaie.", "limit");
      const busy = res.status === 429 || /rate.?limit|429|over capacity|503/i.test(detail);
      if (busy) throw new ChatError("Le service est très demandé en ce moment. Patientez quelques secondes, puis réessayez.", "busy");
      if (res.status === 413 || res.status === 422) throw new ChatError("Ce message est trop long ou la photo est trop lourde. Raccourcis le texte ou choisis une autre photo.", "too_big");
      if (/GROQ_API_KEY/.test(detail)) throw new ChatError("La clé d'API n'est pas configurée sur le serveur.", "config");
      if (/model_not_found|does not exist/i.test(detail)) throw new ChatError("Le modèle d'IA configuré n'est plus disponible. Mettez à jour TEXT_MODEL ou VISION_MODEL côté serveur.", "config");
      throw new ChatError("Le serveur n'a pas pu préparer de réponse. Réessayez dans un instant.", "api");
    }
    return normalize((await res.json()).reply);
  } catch (e) {
    if (e instanceof ChatError) throw e;
    if (e.name === "AbortError") {
      if (!timedOut) throw new ChatError("stopped", "stopped");
      throw new ChatError("Le serveur met trop de temps à répondre. Réessayez.", "timeout");
    }
    throw new ChatError("Impossible de joindre le serveur. Vérifiez qu'il est démarré, puis réessayez.", "network");
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", stop);
  }
}
