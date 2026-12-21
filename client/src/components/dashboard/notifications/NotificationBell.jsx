import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, CheckCheck, Trash2, Check, ArrowRight, Mail, Users, ClipboardList, ShieldAlert } from "lucide-react";
import { useNotificationStore } from "@/store/notificationStore";
import { useAuthStore } from "@/store/authStore";
import { CATEGORIES, NotificationIcon, metaFor, timeAgo, groupByDay } from "./notificationMeta";
import EmptyState from "@/components/dashboard/ui/EmptyState";

const fmt = (n) => (n > 99 ? "99+" : String(n));

/** Header bell: badge + classy dropdown with category tabs and quick stats. */
export default function NotificationBell() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { counts, latest, markAsRead, markAllAsRead, deleteNotification, refreshSummary } = useNotificationStore();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("all");
  const ref = useRef(null);
  const unread = counts.notifications;

  useEffect(() => {
    if (open) refreshSummary();
  }, [open]);

  useEffect(() => {
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const tabs = useMemo(() => {
    const byCat = {};
    for (const n of latest) {
      const c = metaFor(n.type).category;
      if (!n.isRead) byCat[c] = (byCat[c] || 0) + 1;
    }
    const present = Object.keys(CATEGORIES).filter((c) => latest.some((n) => metaFor(n.type).category === c));
    return [{ key: "all", label: "All", count: unread }, { key: "unread", label: "Unread", count: unread },
      ...present.map((c) => ({ key: c, label: CATEGORIES[c].label, count: byCat[c] || 0 }))];
  }, [latest, unread]);

  const items = useMemo(
    () => latest.filter((n) => (tab === "all" ? true : tab === "unread" ? !n.isRead : metaFor(n.type).category === tab)),
    [latest, tab]
  );

  const quick = [
    { key: "contacts", label: "New messages", icon: Mail, href: "/dashboard/contacts", tone: "text-violet-600 bg-violet-50" },
    { key: "subscribers", label: "New subscribers", icon: Users, href: "/dashboard/subscribers", tone: "text-teal-600 bg-teal-50" },
    { key: "mande", label: "Pending M&E", icon: ClipboardList, href: "/dashboard/mande", tone: "text-indigo-600 bg-indigo-50" },
    ...(user?.role === "superAdmin"
      ? [{ key: "audit", label: "Security alerts", icon: ShieldAlert, href: "/dashboard/audit", tone: "text-red-600 bg-red-50" }]
      : []),
  ].filter((q) => counts[q.key] > 0);

  const go = async (n) => {
    if (!n.isRead) markAsRead(n._id);
    setOpen(false);
    if (n.link) router.push(n.link);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
        aria-expanded={open}
        className={`relative p-2 rounded-xl transition-colors ${open ? "bg-[#24c2c2]/10 text-[#0e4f6b]" : "text-gray-500 hover:bg-gray-100"}`}
      >
        <motion.span
          key={unread}
          animate={unread ? { rotate: [0, -14, 12, -8, 6, 0] } : {}}
          transition={{ duration: 0.6 }}
          className="block"
        >
          <Bell size={19} />
        </motion.span>
        <AnimatePresence>
          {unread > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-gradient-to-br from-rose-500 to-red-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white shadow-sm"
            >
              {fmt(unread)}
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="fixed sm:absolute inset-x-3 sm:inset-x-auto top-16 sm:top-full sm:right-0 sm:mt-2 sm:w-[400px] bg-white rounded-2xl shadow-2xl shadow-black/10 ring-1 ring-black/5 overflow-hidden z-50"
          >
            {/* Header */}
            <div className="px-4 pt-4 pb-3 bg-gradient-to-br from-[#082c2c] to-[#0e4f6b] text-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold">Notifications</p>
                  <p className="text-[11px] text-white/60">{unread ? `${unread} unread` : "You're all caught up"}</p>
                </div>
                {unread > 0 && (
                  <button onClick={markAllAsRead} className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors">
                    <CheckCheck size={13} /> Mark all read
                  </button>
                )}
              </div>
              {quick.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {quick.map((q) => (
                    <Link key={q.key} href={q.href} onClick={() => setOpen(false)} className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full bg-white text-[11px] font-medium text-gray-700 hover:shadow-md transition-shadow">
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center ${q.tone}`}><q.icon size={11} /></span>
                      <span className="font-bold">{fmt(counts[q.key])}</span> {q.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Tabs */}
            <div className="flex gap-1 px-3 py-2 border-b border-gray-100 overflow-x-auto">
              {tabs.map((t) => (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${tab === t.key ? "bg-[#082c2c] text-white" : "text-gray-500 hover:bg-gray-100"}`}
                >
                  {t.label}
                  {t.count > 0 && <span className={`text-[10px] font-bold ${tab === t.key ? "text-[#7de3e3]" : "text-[#1a9999]"}`}>{t.count}</span>}
                </button>
              ))}
            </div>

            {/* List */}
            <div className="max-h-[min(60vh,420px)] overflow-y-auto">
              {items.length === 0 ? (
                <EmptyState art="bell" size="sm" title={tab === "unread" ? "You're all caught up" : "Nothing here"} description="New activity shows up here in real time." />
              ) : (
                groupByDay(items).map((g) => (
                  <div key={g.label}>
                    <p className="sticky top-0 z-10 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-gray-400 bg-white/95 backdrop-blur">{g.label}</p>
                    {g.items.map((n) => (
                      <div key={n._id} className={`group relative flex gap-3 px-4 py-3 cursor-pointer transition-colors ${n.isRead ? "hover:bg-gray-50" : "bg-[#24c2c2]/[0.06] hover:bg-[#24c2c2]/10"}`} onClick={() => go(n)}>
                        {!n.isRead && <span className="absolute left-1.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-[#24c2c2]" />}
                        <NotificationIcon type={n.type} size="sm" />
                        <div className="min-w-0 flex-1 pr-12">
                          <p className={`text-[13px] leading-snug truncate ${n.isRead ? "text-gray-700" : "font-semibold text-gray-900"}`}>{n.title}</p>
                          <p className="text-xs text-gray-500 line-clamp-2 mt-0.5">{n.message}</p>
                          <p className="text-[10px] text-gray-400 mt-1">{timeAgo(n.createdAt)}</p>
                        </div>
                        <div className="absolute right-3 top-3 flex gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                          {!n.isRead && (
                            <button onClick={(e) => { e.stopPropagation(); markAsRead(n._id); }} title="Mark as read" aria-label="Mark as read" className="p-1.5 rounded-lg text-gray-400 hover:text-[#1a9999] hover:bg-white">
                              <Check size={13} />
                            </button>
                          )}
                          <button onClick={(e) => { e.stopPropagation(); deleteNotification(n._id); }} title="Delete" aria-label="Delete" className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-white">
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ))
              )}
            </div>

            <Link href="/dashboard/notifications" onClick={() => setOpen(false)} className="flex items-center justify-center gap-1.5 py-3 text-xs font-semibold text-[#0e4f6b] border-t border-gray-100 hover:bg-gray-50">
              Open notification centre <ArrowRight size={13} />
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
