import { motion } from "framer-motion";
import { ChefHat } from "lucide-react";
import { ThinkingLine } from "./Motion";

export const BotAvatar = ({ busy = false }) => (
  <div className="relative grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-ink" aria-hidden="true">
    {busy && (
      <motion.span className="absolute inset-0 rounded-full border-2 border-accent/50 border-t-accent"
        animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1.1, ease: "linear" }} />
    )}
    <ChefHat size={16} />
  </div>
);

const LINES = [
  "ReCook réfléchit...",
  "Il fouille dans tes placards...",
  "Il cherche la meilleure recette...",
  "Il vérifie le temps de cuisson...",
  "Encore un instant, le service est un peu chargé...",
];

export default function LoadingIndicator() {
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-3" role="status">
      <BotAvatar busy />
      <ThinkingLine lines={LINES} />
    </motion.div>
  );
}
