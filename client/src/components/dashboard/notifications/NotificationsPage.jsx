import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { motion, AnimatePresence } from "framer-motion";
import { Check, CheckCheck, Trash2, RefreshCw, Mail, Users, ClipboardList, ShieldAlert, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useNotificationStore } from "@/store/notificationStore";
import { useAuthStore } from "@/store/authStore";
import DashboardHeader from "@/components/dashboard/layout/DashboardHeader";
import BulkActionBar from "@/components/dashboard/ui/BulkActionBar";
import { Checkbox } from "@/components/dashboard/ui/DataTable";
import useSelection from "@/hooks/useSelection";
import { CATEGORIES, NotificationIcon, metaFor, timeAgo, groupByDay, typesFor } from "./notificationMeta";
import EmptyState from "@/components/dashboard/ui/EmptyState";

const PAGE_SIZE = 20;

function OverviewCard({ icon: Icon, label, value, href, tone, hint }) {
  return (
    <Link href={href} className="group relative bg-white rounded-2xl border border-gray-100 p-4 hover:shadow-lg hover:shadow-black/5 hover:-translate-y-0.5 transition-all">
      <div className="flex items-start justify-between">
        <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${tone}`}><Icon size={18} /></span>
        <ArrowUpRight size={15} className="text-gray-300 group-hover:text-[#1a9999] transition-colors" />
      </div>
      <p className="mt-3 text-2xl font-bold text-gray-900 tabular-nums">{value}</p>
      <p className="text-xs font-medium text-gray-600">{label}</p>
      <p className="text-[11px] text-gray-400">{hint}</p>
    </Link>
  );
}

/** Notification centre: overview of everything that needs attention + the full feed. */
export default function NotificationsPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const {
    notifications, counts, pagination, isLoading, fetchNotifications,
    markAsRead, markAllAsRead, deleteNotification, clearReadNotifications, bulk, refreshSummary,
  } = useNotificationStore();
  const [tab, setTab] = useState("all");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(null);
  const selection = useSelection(`${tab}|${page}`);

  const params = useMemo(() => {
    const p = { page, limit: PAGE_SIZE };
    if (tab === "unread") p.unread = "true";
    else if (tab !== "all") p.types = typesFor(tab).join(",");
    return p;
  }, [tab, page]);

  useEffect(() => {
    fetchNotifications(params);
  }, [params]);
  useEffect(() => {
    refreshSummary();
  }, []);

  const overview = [
    { key: "contacts", icon: Mail, label: "New messages", hint: "Awaiting a reply", href: "/dashboard/contacts", tone: "bg-violet-50 text-violet-600" },
    { key: "subscribers", icon: Users, label: "New subscribers", hint: "Since your last visit", href: "/dashboard/subscribers", tone: "bg-teal-50 text-teal-600" },
    { key: "mande", icon: ClipboardList, label: "Pending M&E", hint: "Awaiting review", href: "/dashboard/mande", tone: "bg-indigo-50 text-indigo-600" },
    ...(user?.role === "superAdmin"
      ? [{ key: "audit", icon: ShieldAlert, label: "Security alerts", hint: "Failed actions since last check", href: "/dashboard/audit", tone: "bg-red-50 text-red-600" }]
      : []),
  ];

  const tabs = [
    { key: "all", label: "All" },
    { key: "unread", label: "Unread", count: counts.notifications },
    ...Object.entries(CATEGORIES).map(([key, c]) => ({ key, label: c.label })),
  ];

  const pageIds = notifications.map((n) => n._id);
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => selection.selected.includes(id));

  const open = (n) => {
    if (!n.isRead) markAsRead(n._id);
    if (n.link) router.push(n.link);
  };

  const runBulk = async (action) => {
    setBusy(action);
    const ok = await bulk(action, selection.selected);
    setBusy(null);
    if (ok) {
      selection.clear();
      if (action === "delete") fetchNotifications(params);
    }
  };

  return (
    <div>
      <DashboardHeader title="Notification centre" subtitle="Everything that needs your attention, in one place" />

      <div className="p-4 sm:p-6 space-y-6 max-w-5xl">
        {/* Overview */}
        <div className={`grid grid-cols-2 gap-3 sm:gap-4 ${overview.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
          {overview.map((o) => <OverviewCard key={o.key} {...o} value={(counts[o.key] || 0).toLocaleString()} />)}
        </div>

        {/* Feed */}
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="flex flex-wrap items-center gap-3 px-4 py-3 border-b border-gray-100">
            <div className="flex gap-1 overflow-x-auto -mx-1 px-1">
              {tabs.map((t) => (
                <button
                  key={t.key}
                  onClick={() => { setTab(t.key); setPage(1); }}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${tab === t.key ? "bg-[#082c2c] text-white" : "text-gray-500 hover:bg-gray-100"}`}
                >
                  {t.label}
                  {t.count > 0 && <span className={`text-[10px] font-bold ${tab === t.key ? "text-[#7de3e3]" : "text-[#1a9999]"}`}>{t.count}</span>}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5 ml-auto">
              {counts.notifications > 0 && (
                <button onClick={markAllAsRead} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1a9999] rounded-lg hover:bg-[#24c2c2]/10">
                  <CheckCheck size={14} /> Mark all read
                </button>
              )}
              <button onClick={clearReadNotifications} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-500 rounded-lg hover:bg-gray-100">
                <Trash2 size={13} /> Clear read
              </button>
              <button onClick={() => { fetchNotifications(params); refreshSummary(); }} aria-label="Refresh" className="p-1.5 text-gray-500 hover:bg-gray-100 rounded-lg">
                <RefreshCw size={14} />
              </button>
            </div>
          </div>

          {notifications.length > 0 && !isLoading && (
            <div className="flex items-center gap-3 px-4 py-2 bg-gray-50/60 border-b border-gray-100 text-xs text-gray-500">
              <Checkbox
                checked={allOnPage}
                indeterminate={selection.selected.length > 0}
                onChange={() => selection.setSelected(allOnPage ? [] : pageIds)}
                label="Select all on this page"
              />
              {selection.selected.length ? `${selection.selected.length} selected` : "Select all on this page"}
            </div>
          )}

          {isLoading ? (
            <div className="divide-y divide-gray-50">
              {Array.from({ length: 6 }).map((_, i) => (
                <motion.div key={i} className="px-5 py-4 flex gap-3" animate={{ opacity: [0.4, 0.8, 0.4] }} transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.08 }}>
                  <div className="w-10 h-10 bg-gray-100 rounded-xl" />
                  <div className="flex-1 space-y-2 py-1">
                    <div className="h-3 bg-gray-100 rounded w-2/3" />
                    <div className="h-3 bg-gray-100 rounded w-1/2" />
                  </div>
                </motion.div>
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <EmptyState
              art="bell"
              title={tab === "unread" ? "You're all caught up" : "Nothing here yet"}
              description="New activity appears here automatically."
            />
          ) : (
            groupByDay(notifications).map((g) => (
              <div key={g.label}>
                <p className="px-5 pt-4 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-gray-400">{g.label}</p>
                <AnimatePresence initial={false}>
                  {g.items.map((n) => {
                    const isSel = selection.selected.includes(n._id);
                    return (
                      <motion.div
                        key={n._id}
                        layout
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0, height: 0 }}
                        onClick={() => open(n)}
                        className={`group relative flex items-start gap-3 px-5 py-3.5 cursor-pointer transition-colors ${isSel ? "bg-[#24c2c2]/10" : n.isRead ? "hover:bg-gray-50" : "bg-[#24c2c2]/[0.05] hover:bg-[#24c2c2]/10"}`}
                      >
                        <div className="pt-2.5" onClick={(e) => e.stopPropagation()}>
                          <Checkbox
                            checked={isSel}
                            onChange={() => selection.setSelected(isSel ? selection.selected.filter((id) => id !== n._id) : [...selection.selected, n._id])}
                            label={`Select “${n.title}”`}
                          />
                        </div>
                        <NotificationIcon type={n.type} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start gap-2">
                            <p className={`text-sm leading-snug flex-1 ${n.isRead ? "text-gray-700" : "font-semibold text-gray-900"}`}>{n.title}</p>
                            <span className="text-[11px] text-gray-400 whitespace-nowrap">{timeAgo(n.createdAt)}</span>
                          </div>
                          <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{n.message}</p>
                          <div className="flex items-center gap-2 mt-1.5">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#1a9999]">{CATEGORIES[metaFor(n.type).category].label}</span>
                            {n.actorName && <span className="text-[10px] text-gray-400">· by {n.actorName}{n.actorRole ? ` (${n.actorRole})` : ""}</span>}
                          </div>
                        </div>
                        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                          {!n.isRead && (
                            <button onClick={() => markAsRead(n._id)} title="Mark as read" aria-label="Mark as read" className="p-1.5 text-gray-400 hover:text-[#1a9999] hover:bg-white rounded-lg"><Check size={14} /></button>
                          )}
                          <button onClick={() => deleteNotification(n._id)} title="Delete" aria-label="Delete" className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-white rounded-lg"><Trash2 size={14} /></button>
                        </div>
                        {!n.isRead && <span className="absolute left-1.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-[#24c2c2]" />}
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            ))
          )}

          {pagination && pagination.pages > 1 && (
            <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100">
              <p className="text-xs text-gray-500">
                {(pagination.page - 1) * pagination.limit + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
              </p>
              <div className="flex items-center gap-1">
                <button disabled={!pagination.hasPrev} onClick={() => setPage((p) => p - 1)} aria-label="Previous page" className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-30"><ChevronLeft size={16} /></button>
                <span className="text-xs text-gray-600 px-2">{pagination.page} / {pagination.pages}</span>
                <button disabled={!pagination.hasNext} onClick={() => setPage((p) => p + 1)} aria-label="Next page" className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-30"><ChevronRight size={16} /></button>
              </div>
            </div>
          )}
        </div>
      </div>

      <BulkActionBar
        count={selection.selected.length}
        noun="notification"
        busy={busy}
        onClear={selection.clear}
        actions={[
          { key: "read", label: "Mark read", icon: Check, onClick: () => runBulk("read") },
          { key: "delete", label: "Delete", icon: Trash2, variant: "danger", onClick: () => runBulk("delete") },
        ]}
      />
    </div>
  );
}
