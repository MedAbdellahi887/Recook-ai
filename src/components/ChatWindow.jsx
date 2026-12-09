import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import ChatMessage from "./ChatMessage";
import LoadingIndicator from "./LoadingIndicator";

const FOLLOW = {
  recipe: [
    ["Version végétarienne", "Peux-tu me proposer une version végétarienne de cette recette ?"],
    ["Plus rapide", "Comment faire cette recette plus rapidement ?"],
    ["Sans four", "Peux-tu adapter cette recette sans four ?"],
    ["Liste de courses", "Fais-moi la liste de courses pour cette recette, rangée par rayon."],
    ["Une autre idée", "Propose-moi une autre recette avec les mêmes ingrédients."],
  ],
  text: [
    ["Propose une recette", "Propose-moi une recette concrète à partir de ça."],
    ["Plus simplement", "Peux-tu l'expliquer plus simplement ?"],
  ],
};

function FollowUps({ type, onPick }) {
  const items = FOLLOW[type] || [];
  if (!items.length) return null;
  return (
    <motion.div className="flex flex-wrap gap-2 sm:pl-11" aria-label="Suggestions pour continuer" role="group"
      initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.05, delayChildren: 0.6 } } }}>
      {items.map(([label, prompt]) => (
        <motion.button key={label} className="chip" onClick={() => onPick(prompt)}
          variants={{ hidden: { opacity: 0, y: 6 }, show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] } } }}
          whileHover={{ y: -2 }} whileTap={{ scale: 0.96 }}>
          {label}
        </motion.button>
      ))}
    </motion.div>
  );
}

export default function ChatWindow({ chat }) {
  const end = useRef(null);
  const msgs = chat.active.messages;
  const last = msgs[msgs.length - 1];
  useEffect(() => {
    const box = end.current?.closest("[data-scroll]");
    box?.scrollTo({ top: box.scrollHeight, behavior: "smooth" });
  }, [msgs.length, chat.loading]);
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 pb-4 pt-6 sm:pt-10" role="log" aria-label="Conversation">
      <AnimatePresence initial={false}>
        {msgs.map((m, i) => (
          <ChatMessage key={m.id} msg={m} isLast={i === msgs.length - 1} busy={chat.busy} isFav={m.type === "recipe" && chat.isFavorite(m)}
            onFav={chat.toggleFavorite} onCopy={chat.copy} onRetry={chat.regenerate} notify={chat.notify} />
        ))}
        {chat.loading && <LoadingIndicator key="loading" />}
      </AnimatePresence>
      {!chat.busy && last?.role === "assistant" && last.type !== "error" && last.type !== "stopped" && (
        <div className="-mt-4"><FollowUps key={last.id} type={last.type} onPick={(p) => chat.send(p)} /></div>
      )}
      <div ref={end} />
    </div>
  );
}
