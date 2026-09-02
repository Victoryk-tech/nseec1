"use client";
import { useState } from "react";
import Link from "next/link";
import { FaChevronDown } from "react-icons/fa";
import { AnimatePresence, motion } from "framer-motion";

/** One row in the mobile accordion — recurses for items with `children`. */
function MobileRow({ item, isActiveLink, onNavigate, depth = 1 }) {
  const [open, setOpen] = useState(false);
  const hasChildren = item.children?.length > 0;

  if (!hasChildren) {
    return (
      <Link
        href={item.path}
        onClick={onNavigate}
        className={`block px-4 py-2 rounded-md text-sm transition-colors ${
          isActiveLink(item.path) ? "text-[#24C2C2] bg-[#24C2C2]/10" : "text-gray-600 hover:text-[#24C2C2] hover:bg-gray-100"
        }`}
      >
        {item.label}
      </Link>
    );
  }

  return (
    <div>
      <div className="flex items-center">
        <Link
          href={item.path}
          onClick={onNavigate}
          className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            isActiveLink(item.path) ? "text-[#24C2C2] bg-[#24C2C2]/10" : "text-gray-600 hover:text-[#24C2C2] hover:bg-gray-100"
          }`}
        >
          {item.label}
        </Link>
        <button
          onClick={() => setOpen((o) => !o)}
          className="p-2 text-gray-400 hover:text-[#24C2C2] flex-shrink-0"
          aria-label={`Toggle ${item.label} submenu`}
        >
          <FaChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="ml-3 mt-1 space-y-1 overflow-hidden border-l border-gray-100 pl-2"
          >
            {item.children.map((child) => (
              <MobileRow key={child.path} item={child} isActiveLink={isActiveLink} onNavigate={onNavigate} depth={depth + 1} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Top-level mobile accordion item for the drawer nav. */
export default function MobileDropdown({ item, isOpen, hasActiveDropdownItem, isActiveLink, onToggle, onNavigate }) {
  return (
    <div>
      <button
        onClick={onToggle}
        className={`w-full flex items-center justify-between px-4 py-3 text-left rounded-md transition-colors ${
          hasActiveDropdownItem ? "text-[#24C2C2] bg-[#24C2C2]/10" : "hover:bg-gray-100"
        }`}
      >
        <span className="font-medium">{item.label}</span>
        <FaChevronDown className={`w-4 h-4 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="ml-4 mt-2 space-y-1 overflow-hidden"
          >
            {item.items.map((subItem) => (
              <MobileRow key={subItem.path} item={subItem} isActiveLink={isActiveLink} onNavigate={onNavigate} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
