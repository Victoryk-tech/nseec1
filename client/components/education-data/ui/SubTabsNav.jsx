"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * In-page pill navigation for jumping between sibling sub-pages within
 * Digest of Statistics or Demographics, without going back through the
 * navbar dropdown. Shared by every sub-page in both sections.
 */
export default function SubTabsNav({ items }) {
  const pathname = usePathname();

  return (
    <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-gray-100">
      <div className="max-w-[100rem] mx-auto px-4 sm:px-6 lg:px-10">
        <nav className="flex gap-1.5 overflow-x-auto py-3 scrollbar-hide">
          {items.map((item) => {
            const active = pathname === item.path;
            return (
              <Link
                key={item.path}
                href={item.path}
                className={`flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-full whitespace-nowrap transition-colors duration-150 ${
                  active
                    ? "bg-[#24c2c2] text-white"
                    : "text-gray-500 hover:text-[#0e4f6b] hover:bg-gray-100"
                }`}
              >
                {item.icon && <item.icon className="w-3.5 h-3.5" />}
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
