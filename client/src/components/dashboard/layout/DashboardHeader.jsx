import { Menu, PanelLeftClose } from "lucide-react";
import { useUIStore } from "@/store/uiStore";
import { useAuthStore } from "@/store/authStore";
import NotificationBell from "@/components/dashboard/notifications/NotificationBell";

export default function DashboardHeader({ title, subtitle }) {
  const { toggleSidebar, collapseSidebar, sidebarCollapsed } = useUIStore();
  const { user } = useAuthStore();

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-gray-100 px-4 sm:px-6 h-16 flex items-center gap-4">
      <div className="flex items-center gap-2">
        <button onClick={toggleSidebar} aria-label="Open menu" className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 lg:hidden">
          <Menu size={18} />
        </button>
        <button onClick={collapseSidebar} aria-label="Collapse sidebar" className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 hidden lg:flex">
          <PanelLeftClose size={18} className={`transition-transform ${sidebarCollapsed ? "rotate-180" : ""}`} />
        </button>
      </div>

      <div className="flex-1 min-w-0">
        {title && (
          <div>
            <h1 className="text-sm font-semibold text-gray-900 truncate">{title}</h1>
            {subtitle && <p className="text-xs text-gray-500 truncate">{subtitle}</p>}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <NotificationBell />
        <div
          title={user?.name}
          className="w-8 h-8 rounded-full bg-[#24c2c2]/10 border border-[#24c2c2]/30 flex items-center justify-center text-[#0e4a4a] font-semibold text-sm"
        >
          {user?.name?.[0]?.toUpperCase()}
        </div>
      </div>
    </header>
  );
}
