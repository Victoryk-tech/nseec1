"use client";
import { useState, useRef } from "react";
import Link from "next/link";
import { FaChevronDown } from "react-icons/fa";
import { ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useEdgeAwarePosition } from "./useEdgeAwarePosition";

/**
 * A single row inside an open dropdown panel. Plain link if it has no
 * `children`; if it does, hovering reveals a flyout submenu to the right —
 * this is what makes multi-level nesting possible (e.g. Education Data ->
 * Digest of Statistics -> School Distribution).
 */
function DropdownRow({ item, isActiveLink, onNavigate }) {
  const [flyoutOpen, setFlyoutOpen] = useState(false);
  const closeTimer = useRef(null);
  const hasChildren = item.children?.length > 0;
  const [flyoutRef, flip] = useEdgeAwarePosition(flyoutOpen);

  const open = () => {
    clearTimeout(closeTimer.current);
    setFlyoutOpen(true);
  };
  const scheduleClose = () => {
    closeTimer.current = setTimeout(() => setFlyoutOpen(false), 150);
  };

  return (
    <div className="relative" onMouseEnter={hasChildren ? open : undefined} onMouseLeave={hasChildren ? scheduleClose : undefined}>
      <Link
        href={item.path}
        onClick={onNavigate}
        className={`flex items-center justify-between gap-3 px-4 py-2 text-sm rounded-md transition-colors ${
          isActiveLink(item.path)
            ? "text-[#24C2C2] bg-[#24C2C2]/10"
            : "text-gray-600 hover:text-[#24C2C2] hover:bg-gray-100"
        }`}
      >
        <span className="flex items-center gap-2">
          {item.icon && <item.icon className="w-3.5 h-3.5 text-[#24c2c2]/70 flex-shrink-0" />}
          {item.label}
        </span>
        {hasChildren && <ChevronRight className="w-3.5 h-3.5 text-gray-300 flex-shrink-0" />}
      </Link>

      {hasChildren && (
        <AnimatePresence>
          {flyoutOpen && (
            <motion.div
              ref={flyoutRef}
              initial={{ opacity: 0, x: flip ? 6 : -6 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: flip ? 6 : -6 }}
              transition={{ duration: 0.15 }}
              className={`absolute top-0 bg-white shadow-xl rounded-md py-2 w-64 z-50 border border-gray-200 ${
                flip ? "right-full mr-1" : "left-full ml-1"
              }`}
            >
              {item.children.map((child) => (
                <Link
                  key={child.path}
                  href={child.path}
                  onClick={onNavigate}
                  className={`flex items-center gap-2 px-4 py-2 text-sm transition-colors ${
                    isActiveLink(child.path)
                      ? "text-[#24C2C2] bg-[#24C2C2]/10"
                      : "text-gray-600 hover:text-[#24C2C2] hover:bg-gray-100"
                  }`}
                >
                  {child.icon && <child.icon className="w-3.5 h-3.5 text-[#24c2c2]/70 flex-shrink-0" />}
                  {child.label}
                </Link>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}

/**
 * Top-level nav dropdown — hover-activated (with a short close delay so
 * crossing from the button into the panel doesn't flicker), click also
 * toggles it for keyboard/touch users. Delegates each row to DropdownRow,
 * which handles further nesting on its own.
 */
export default function DesktopDropdown({ item, isOpen, isActiveLink, hasActiveDropdownItem, onOpen, onScheduleClose, onToggle, onNavigate }) {
  const [panelRef, flip] = useEdgeAwarePosition(isOpen);

  return (
    <div className="relative" onMouseEnter={onOpen} onMouseLeave={onScheduleClose}>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        className={`flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-md transition-colors duration-200 ${
          hasActiveDropdownItem
            ? "text-[#24C2C2] bg-[#24C2C2]/10"
            : "hover:text-[#24C2C2] hover:bg-[#24C2C2]/5"
        }`}
      >
        {item.label}
        <FaChevronDown className={`w-3 h-3 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            ref={panelRef}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className={`absolute top-full min-w-56 bg-white shadow-xl rounded-md py-2 z-50 border border-gray-200 ${
              flip ? "right-0" : "left-0"
            }`}
          >
            {item.items.map((subItem) => (
              <DropdownRow key={subItem.path} item={subItem} isActiveLink={isActiveLink} onNavigate={onNavigate} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
