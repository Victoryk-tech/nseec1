import { create } from "zustand";
import dashApi from "@/lib/api/dashApi";
import toast from "react-hot-toast";

const POLL_MS = 30_000;
let pollTimer = null;
let onVisibility = null;

const EMPTY_COUNTS = { notifications: 0, contacts: 0, subscribers: 0, mande: 0, audit: 0 };

/**
 * Notification centre state.
 *  - `counts`  : badge numbers for the bell + sidebar (one /summary call)
 *  - `latest`  : newest notifications for the bell panel
 *  - `incoming`: arrivals since the previous poll (shown as toasts once)
 *  - `notifications` / `pagination`: the full Notifications page list
 */
export const useNotificationStore = create((set, get) => ({
  counts: EMPTY_COUNTS,
  latest: [],
  incoming: [],
  summaryLoaded: false,
  newestSeenAt: 0,

  notifications: [],
  unreadCount: 0, // kept for existing consumers (= counts.notifications)
  pagination: null,
  isLoading: false,
  filters: { page: 1, limit: 20, unread: "" },

  setFilters: (filters) => set({ filters: { ...get().filters, ...filters } }),

  // ── Summary / polling ─────────────────────────────────────────────────────
  refreshSummary: async () => {
    try {
      const { data } = await dashApi.get("/notifications/summary");
      const { counts, latest } = data.data;
      const { summaryLoaded, newestSeenAt } = get();
      const newest = latest.reduce((m, n) => Math.max(m, new Date(n.createdAt).getTime()), newestSeenAt);
      // Toast only genuinely new, unread items — never on the first load.
      const incoming = summaryLoaded
        ? latest.filter((n) => !n.isRead && new Date(n.createdAt).getTime() > newestSeenAt)
        : [];
      set({
        counts: { ...EMPTY_COUNTS, ...counts },
        unreadCount: counts.notifications,
        latest,
        summaryLoaded: true,
        newestSeenAt: newest,
        ...(incoming.length && { incoming: [...get().incoming, ...incoming] }),
      });
    } catch {
      // Silent: a failed poll shouldn't interrupt work.
    }
  },

  consumeIncoming: () => {
    const items = get().incoming;
    if (items.length) set({ incoming: [] });
    return items;
  },

  startPolling: () => {
    if (pollTimer) return;
    get().refreshSummary();
    pollTimer = setInterval(() => {
      if (document.visibilityState === "visible") get().refreshSummary();
    }, POLL_MS);
    // Catch up immediately when the tab regains focus.
    onVisibility = () => document.visibilityState === "visible" && get().refreshSummary();
    document.addEventListener("visibilitychange", onVisibility);
  },

  stopPolling: () => {
    clearInterval(pollTimer);
    pollTimer = null;
    if (onVisibility) document.removeEventListener("visibilitychange", onVisibility);
    onVisibility = null;
    set({ counts: EMPTY_COUNTS, latest: [], incoming: [], summaryLoaded: false, newestSeenAt: 0 });
  },

  /** Clear a "new since last visit" badge (subscribers, audit). */
  markSeen: async (section) => {
    set((s) => ({ counts: { ...s.counts, [section]: 0 } }));
    try {
      await dashApi.post("/notifications/seen", { section });
    } catch {}
  },

  // ── Full list ─────────────────────────────────────────────────────────────
  fetchNotifications: async (params) => {
    set({ isLoading: true });
    try {
      const p = params || get().filters;
      const query = new URLSearchParams(
        Object.fromEntries(Object.entries(p).filter(([, v]) => v !== "" && v !== undefined))
      ).toString();
      const { data } = await dashApi.get(`/notifications?${query}`);
      set((s) => ({
        notifications: data.data.data,
        pagination: data.data.pagination,
        unreadCount: data.data.unreadCount,
        counts: { ...s.counts, notifications: data.data.unreadCount },
        isLoading: false,
      }));
    } catch {
      set({ isLoading: false });
    }
  },

  // Keep the page list, the bell panel and the badge in step after any change.
  _applyLocal: (ids, change) =>
    set((s) => {
      const idSet = new Set(ids);
      const wasUnread = [...s.notifications, ...s.latest].filter((n) => idSet.has(n._id) && !n.isRead);
      const unreadDrop = new Set(wasUnread.map((n) => n._id)).size;
      const apply = (list) =>
        change === "delete" ? list.filter((n) => !idSet.has(n._id)) : list.map((n) => (idSet.has(n._id) ? { ...n, isRead: true } : n));
      const unread = Math.max(0, s.counts.notifications - unreadDrop);
      return {
        notifications: apply(s.notifications),
        latest: apply(s.latest),
        counts: { ...s.counts, notifications: unread },
        unreadCount: unread,
      };
    }),

  markAsRead: async (id) => {
    get()._applyLocal([id], "read");
    try {
      await dashApi.patch(`/notifications/${id}/read`);
    } catch {}
  },

  markAllAsRead: async () => {
    try {
      await dashApi.patch("/notifications/read-all");
      set((s) => ({
        notifications: s.notifications.map((n) => ({ ...n, isRead: true })),
        latest: s.latest.map((n) => ({ ...n, isRead: true })),
        counts: { ...s.counts, notifications: 0 },
        unreadCount: 0,
      }));
      toast.success("All caught up");
    } catch {
      toast.error("Couldn't mark notifications as read");
    }
  },

  deleteNotification: async (id) => {
    get()._applyLocal([id], "delete");
    try {
      await dashApi.delete(`/notifications/${id}`);
    } catch {
      toast.error("Couldn't delete the notification");
    }
  },

  /** Bulk "read" | "delete" on selected notifications. */
  bulk: async (action, ids) => {
    try {
      const { data } = await dashApi.post("/notifications/bulk", { action, ids });
      get()._applyLocal(ids, action === "delete" ? "delete" : "read");
      toast.success(data.message);
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || "Bulk action failed");
      return false;
    }
  },

  clearReadNotifications: async () => {
    try {
      await dashApi.delete("/notifications/clear-read");
      set((s) => ({
        notifications: s.notifications.filter((n) => !n.isRead),
        latest: s.latest.filter((n) => !n.isRead),
      }));
      toast.success("Read notifications cleared");
    } catch {
      toast.error("Couldn't clear notifications");
    }
  },
}));
