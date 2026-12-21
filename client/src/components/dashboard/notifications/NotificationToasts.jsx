import { useEffect } from "react";
import { useRouter } from "next/router";
import toast from "react-hot-toast";
import { X } from "lucide-react";
import { useNotificationStore } from "@/store/notificationStore";
import { NotificationIcon, metaFor, CATEGORIES } from "./notificationMeta";

/**
 * Shows a toast card for each notification that arrives while the dashboard is
 * open (fed by the 30s summary poll). Several at once collapse into a summary.
 */
export default function NotificationToasts() {
  const router = useRouter();
  const incoming = useNotificationStore((s) => s.incoming);
  const consumeIncoming = useNotificationStore((s) => s.consumeIncoming);
  const markAsRead = useNotificationStore((s) => s.markAsRead);

  useEffect(() => {
    if (!incoming.length) return;
    const items = consumeIncoming();
    const shown = items.length > 3 ? [items[0]] : items;

    for (const n of shown) {
      const more = items.length > 3 ? items.length - 1 : 0;
      toast.custom(
        (t) => (
          <div
            className={`${t.visible ? "animate-fadeIn" : "opacity-0"} w-[360px] max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-2xl shadow-black/10 ring-1 ring-black/5 p-3.5 flex gap-3 cursor-pointer transition-opacity`}
            onClick={() => {
              toast.dismiss(t.id);
              markAsRead(n._id);
              if (n.link) router.push(n.link);
            }}
          >
            <NotificationIcon type={n.type} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#1a9999]">{CATEGORIES[metaFor(n.type).category].label}</p>
              <p className="text-[13px] font-semibold text-gray-900 leading-snug truncate">{n.title}</p>
              <p className="text-xs text-gray-500 line-clamp-2">{n.message}</p>
              {more > 0 && <p className="text-[11px] text-gray-400 mt-1">+{more} more new notifications</p>}
            </div>
            <button
              onClick={(e) => { e.stopPropagation(); toast.dismiss(t.id); }}
              aria-label="Dismiss"
              className="self-start p-1 rounded-lg text-gray-300 hover:text-gray-500 hover:bg-gray-50"
            >
              <X size={14} />
            </button>
          </div>
        ),
        { duration: 6000, position: "top-right" }
      );
    }
  }, [incoming]);

  return null;
}
