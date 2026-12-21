import * as Notifications from "../repositories/notificationRepository.js";
import { success, error, notFound, badRequest } from "../utils/response.js";
import { parseBulk } from "../utils/bulk.js";
import { paginate, paginatedResponse } from "../utils/pagination.js";
import logger from "../utils/logger.js";

export const getNotifications = async (req, res) => {
  try {
    const { page, limit, skip } = paginate(req.query);
    const { data, total, unreadCount } = await Notifications.list(
      req.user._id,
      {
        unread: req.query.unread === "true",
        types: req.query.types ? String(req.query.types).split(",").filter((t) => /^[A-Z_]{2,40}$/.test(t)) : undefined,
      },
      { limit, skip }
    );
    return success(res, "Notifications retrieved", {
      ...paginatedResponse(data, total, page, limit),
      unreadCount,
    });
  } catch (err) {
    logger.error("Get notifications error:", err);
    return error(res);
  }
};

export const getUnreadCount = async (req, res) => {
  try {
    const count = await Notifications.unreadCount(req.user._id);
    return success(res, "Unread count", { count });
  } catch (err) {
    return error(res);
  }
};

export const markAsRead = async (req, res) => {
  try {
    const notif = await Notifications.markRead(req.params.id, req.user._id);
    if (!notif) return notFound(res, "Notification not found");
    return success(res, "Marked as read", { notification: notif });
  } catch (err) {
    return error(res);
  }
};

export const markAllAsRead = async (req, res) => {
  try {
    await Notifications.markAllRead(req.user._id);
    return success(res, "All notifications marked as read");
  } catch (err) {
    return error(res);
  }
};

export const deleteNotification = async (req, res) => {
  try {
    const deleted = await Notifications.remove(req.params.id, req.user._id);
    if (!deleted) return notFound(res, "Notification not found");
    return success(res, "Notification deleted");
  } catch (err) {
    return error(res);
  }
};

export const clearReadNotifications = async (req, res) => {
  try {
    await Notifications.clearRead(req.user._id);
    return success(res, "Read notifications cleared");
  } catch (err) {
    return error(res);
  }
};

// ── Notification centre ──────────────────────────────────────────────────────

/** GET /notifications/summary — counts for the bell + sidebar badges, and the latest items. */
export const getSummary = async (req, res) => {
  try {
    const data = await Notifications.summary(req.user._id, { includeAudit: req.user.role === "superAdmin" });
    res.set("Cache-Control", "no-store");
    return success(res, "Summary", data);
  } catch (err) {
    logger.error("Notification summary error:", err);
    return error(res);
  }
};

/** POST /notifications/seen { section } — clears the "new since last visit" badge. */
export const markSectionSeen = async (req, res) => {
  const { section } = req.body || {};
  if (!Notifications.SECTIONS.includes(section)) return badRequest(res, "Unknown section");
  try {
    await Notifications.markSeen(req.user._id, section);
    return success(res, "Seen");
  } catch (err) {
    return error(res);
  }
};

/** POST /notifications/bulk { action: "read" | "delete", ids } */
export const bulkNotifications = async (req, res) => {
  const { action, ids, error: invalid } = parseBulk(req.body, ["read", "delete"]);
  if (invalid) return badRequest(res, invalid);
  try {
    const count = await Notifications.bulk(req.user._id, action, ids);
    return success(res, `${count} notification${count === 1 ? "" : "s"} ${action === "delete" ? "deleted" : "marked as read"}`, { count });
  } catch (err) {
    return error(res);
  }
};
