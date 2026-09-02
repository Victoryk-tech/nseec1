"use client";
import { motion } from "framer-motion";

/**
 * White card shell with a consistent header (icon + title [+ description])
 * used to wrap charts, tables, and commentary blocks across Education Data
 * sub-pages — keeps every section visually consistent without repeating
 * the same chrome markup on every page.
 */
export default function SectionCard({ icon: Icon, title, description, children, className = "", delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.45, delay }}
      className={`bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-8 ${className}`}
    >
      {(title || Icon) && (
        <div className="flex items-center gap-3 mb-6">
          {Icon && (
            <div className="w-9 h-9 rounded-xl bg-[#24c2c2]/10 flex items-center justify-center flex-shrink-0">
              <Icon className="w-4.5 h-4.5 text-[#24c2c2]" />
            </div>
          )}
          <div>
            <h3 className="font-playfair text-xl font-bold text-[#0e4f6b]">{title}</h3>
            {description && <p className="text-sm text-gray-500 mt-0.5">{description}</p>}
          </div>
        </div>
      )}
      {children}
    </motion.div>
  );
}
