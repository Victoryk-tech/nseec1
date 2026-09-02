"use client";
import { motion } from "framer-motion";

/**
 * Reusable stat tile used across all Education Data sub-pages —
 * icon + label + big value + optional subtitle/trend.
 */
export default function StatCard({ icon: Icon, label, value, subtitle, trend, color = "#24c2c2", delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4, delay }}
      className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300"
    >
      <div className="flex items-center justify-between mb-4">
        {Icon && (
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: `${color}1a` }}
          >
            <Icon className="w-5 h-5" style={{ color }} />
          </div>
        )}
        {trend && <span className="text-xs font-semibold text-emerald-600">↗ {trend}</span>}
      </div>
      <p className="text-2xl sm:text-3xl font-extrabold text-[#0e4f6b] leading-tight">
        {typeof value === "number" ? value.toLocaleString() : value}
      </p>
      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1.5">{label}</p>
      {subtitle && <p className="text-xs text-gray-400 mt-2">{subtitle}</p>}
    </motion.div>
  );
}
