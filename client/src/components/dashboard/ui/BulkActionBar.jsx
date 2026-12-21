import { AnimatePresence, motion } from "framer-motion";
import { X, Loader2 } from "lucide-react";

const VARIANTS = {
  default: "text-white/90 hover:bg-white/10",
  danger: "text-white bg-red-500/90 hover:bg-red-500",
};

/**
 * Floating action bar shown while rows are selected.
 *   count    number selected
 *   actions  [{ key, label, icon, onClick, variant: "default" | "danger", hidden }]
 *   busy     key of the action in progress (shows a spinner)
 */
export default function BulkActionBar({ count, noun = "item", plural, actions = [], busy, onClear }) {
  const visible = actions.filter((a) => !a.hidden);
  return (
    <AnimatePresence>
      {count > 0 && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: "spring", stiffness: 380, damping: 32 }}
          role="toolbar"
          aria-label="Bulk actions"
          // Centred with flex, not translate-x: Framer Motion owns `transform` here.
          className="fixed bottom-5 inset-x-4 z-40 flex justify-center pointer-events-none"
        >
          <div className="pointer-events-auto max-w-full flex items-center gap-1 pl-4 pr-1.5 py-1.5 rounded-2xl bg-[#082c2c] text-white shadow-2xl shadow-black/25 ring-1 ring-white/10 overflow-x-auto">
            <span className="shrink-0 inline-flex items-center gap-2 pr-3 mr-1 border-r border-white/15 text-sm">
              <span className="min-w-[26px] h-6 px-1.5 rounded-lg bg-[#24c2c2] text-[#082c2c] text-xs font-bold flex items-center justify-center tabular-nums">{count}</span>
              <span className="text-white/80 whitespace-nowrap">{count === 1 ? noun : plural || `${noun}s`} selected</span>
            </span>
            {visible.map((a) => (
              <button
                key={a.key}
                onClick={a.onClick}
                disabled={!!busy}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors disabled:opacity-50 ${VARIANTS[a.variant || "default"]}`}
              >
                {busy === a.key ? <Loader2 size={14} className="animate-spin" /> : a.icon && <a.icon size={14} />}
                {a.label}
              </button>
            ))}
            <button onClick={onClear} disabled={!!busy} aria-label="Clear selection" title="Clear selection (Esc)" className="shrink-0 ml-1 p-2 rounded-xl text-white/60 hover:text-white hover:bg-white/10">
              <X size={15} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
