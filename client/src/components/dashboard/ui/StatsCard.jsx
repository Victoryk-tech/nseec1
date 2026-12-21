import { motion } from "framer-motion";

// Each tone: gradient icon tile + matching glow + corner orb.
const TONES = {
  teal: { tile: "from-[#2fd3d3] to-[#0e8f8f]", glow: "shadow-[#24c2c2]/30", orb: "bg-[#24c2c2]" },
  green: { tile: "from-emerald-400 to-emerald-600", glow: "shadow-emerald-500/30", orb: "bg-emerald-400" },
  amber: { tile: "from-amber-300 to-amber-500", glow: "shadow-amber-500/30", orb: "bg-amber-400" },
  red: { tile: "from-rose-400 to-red-600", glow: "shadow-red-500/30", orb: "bg-rose-400" },
  blue: { tile: "from-sky-400 to-blue-600", glow: "shadow-sky-500/30", orb: "bg-sky-400" },
  purple: { tile: "from-violet-400 to-purple-600", glow: "shadow-violet-500/30", orb: "bg-violet-400" },
  indigo: { tile: "from-indigo-400 to-indigo-600", glow: "shadow-indigo-500/30", orb: "bg-indigo-400" },
};

/** Crafted icon tile: gradient, inner highlight, soft coloured glow. */
export function IconTile({ icon: Icon, color = "teal", size = "md" }) {
  const t = TONES[color] || TONES.teal;
  const box = size === "sm" ? "w-9 h-9 rounded-xl" : "w-11 h-11 rounded-2xl";
  return (
    <span className={`relative ${box} bg-gradient-to-br ${t.tile} shadow-lg ${t.glow} flex items-center justify-center shrink-0`}>
      <span className="absolute inset-x-1 top-0.5 h-1/2 rounded-t-[inherit] bg-gradient-to-b from-white/35 to-transparent" aria-hidden />
      <Icon size={size === "sm" ? 16 : 20} strokeWidth={2.2} className="relative text-white drop-shadow-sm" />
    </span>
  );
}

export default function StatsCard({ icon: Icon, label, value, sub, trend, color = "teal", delay = 0 }) {
  const t = TONES[color] || TONES.teal;
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: "easeOut" }}
      whileHover={{ y: -2 }}
      className="relative overflow-hidden bg-white border border-gray-100 rounded-2xl p-5 hover:shadow-xl hover:shadow-black/[0.04] transition-shadow"
    >
      <span className={`pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full ${t.orb} opacity-[0.08] blur-xl`} aria-hidden />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">{label}</p>
          <p className="text-3xl font-bold text-gray-900 mt-1.5 tabular-nums leading-none">{value ?? "—"}</p>
          {sub && <p className="text-xs text-gray-500 mt-1.5">{sub}</p>}
        </div>
        {Icon && <IconTile icon={Icon} color={color} />}
      </div>
      {trend !== undefined && (
        <p className={`relative text-xs font-medium mt-3 ${trend >= 0 ? "text-emerald-600" : "text-red-500"}`}>
          {trend >= 0 ? "↑" : "↓"} {Math.abs(trend)}% this month
        </p>
      )}
    </motion.div>
  );
}
