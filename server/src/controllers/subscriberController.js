import * as Subscribers from "../repositories/subscriberRepository.js";
import { success, created, error, notFound, badRequest } from "../utils/response.js";
import { parseBulk } from "../utils/bulk.js";
import { paginate, paginatedResponse } from "../utils/pagination.js";
import { sendSubscriberWelcomeEmail, sendUnsubscribeConfirmationEmail } from "../emails/services/subscriberEmail.js";
import { notifyRoles } from "../utils/notificationHelper.js";
import logger from "../utils/logger.js";

export const getSubscribers = async (req, res) => {
  try {
    const { page, limit, skip } = paginate(req.query);
    const { data, total } = await Subscribers.list(
      { status: req.query.status, search: req.query.search },
      { limit, skip }
    );
    return success(res, "Subscribers retrieved", paginatedResponse(data, total, page, limit));
  } catch (err) {
    logger.error("Get subscribers error:", err);
    return error(res);
  }
};

export const getSubscriber = async (req, res) => {
  try {
    const sub = await Subscribers.getById(req.params.id);
    if (!sub) return notFound(res, "Subscriber not found");
    return success(res, "Subscriber retrieved", { subscriber: sub });
  } catch (err) {
    return error(res);
  }
};

export const addSubscriber = async (req, res) => {
  const { email, name, source } = req.body;
  const isWebsite = source === "website";
  try {
    const existing = await Subscribers.getByEmail(email);
    if (existing) {
      if (existing.status === "unsubscribed") {
        const reactivated = await Subscribers.reactivate(existing._id, name);
        const msg = isWebsite
          ? "Welcome back! You've been re-added to our newsletter."
          : "Subscriber re-activated successfully.";
        return success(res, msg, { subscriber: reactivated });
      }
      const msg = isWebsite
        ? "This email is already on our mailing list."
        : "This email is already subscribed.";
      return badRequest(res, msg);
    }

    const { subscriber: sub, unsubscribeToken } = await Subscribers.create({
      email,
      name,
      source: source || "dashboard",
      ipAddress: req.ip,
    });

    const unsubscribeUrl = `${process.env.CLIENT_URL}/unsubscribe?token=${unsubscribeToken}`;
    await sendSubscriberWelcomeEmail({ name, email, unsubscribeUrl }).catch(() => {});

    notifyRoles(["superAdmin", "admin"], {
      type: "SUBSCRIBER_JOINED",
      title: "New Newsletter Subscriber",
      message: `${name || email} subscribed to the NSSEC newsletter`,
      link: "/dashboard/subscribers",
      actorName: name || email,
      resource: "subscriber",
      resourceId: String(sub._id),
    }).catch(() => {});

    const msg = isWebsite
      ? "You're subscribed! Check your inbox for a welcome email."
      : "Subscriber added successfully.";
    return created(res, msg, { subscriber: sub });
  } catch (err) {
    logger.error("Add subscriber error:", err);
    return error(res);
  }
};

export const updateSubscriber = async (req, res) => {
  try {
    const sub = await Subscribers.update(req.params.id, req.body);
    if (!sub) return notFound(res, "Subscriber not found");
    return success(res, "Subscriber updated", { subscriber: sub });
  } catch (err) {
    return error(res);
  }
};

export const deleteSubscriber = async (req, res) => {
  try {
    const deleted = await Subscribers.remove(req.params.id);
    if (!deleted) return notFound(res, "Subscriber not found");
    return success(res, "Subscriber deleted");
  } catch (err) {
    return error(res);
  }
};

export const getSubscriberStats = async (req, res) => {
  try {
    const s = await Subscribers.stats();
    return success(res, "Subscriber stats", {
      total: s.total,
      active: s.active,
      unsubscribed: s.unsubscribed,
      bounced: s.bounced,
      thisMonth: s.this_month,
    });
  } catch (err) {
    return error(res);
  }
};

export const unsubscribeByToken = async (req, res) => {
  const { token } = req.params;
  try {
    const result = await Subscribers.unsubscribeByToken(token);
    if (!result.found) return notFound(res, "Invalid unsubscribe link");
    if (result.already) return success(res, "You are already unsubscribed.");

    const sub = result.subscriber;
    await sendUnsubscribeConfirmationEmail({ name: sub.name, email: sub.email }).catch(() => {});

    return success(res, "You have been unsubscribed successfully.");
  } catch (err) {
    return error(res);
  }
};

// Quote every cell and double embedded quotes; prefix formula-like values so a
// subscriber "name" such as =HYPERLINK(...) can't execute when opened in Excel.
const csvCell = (value) => {
  let text = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};

export const exportSubscribers = async (req, res) => {
  try {
    const subs = await Subscribers.exportRows(req.query.status);
    const csv = [
      "Name,Email,Status,Source,Subscribed At",
      ...subs.map((s) =>
        [s.name, s.email, s.status, s.source, new Date(s.created_at).toISOString()].map(csvCell).join(",")
      ),
    ].join("\n");

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=subscribers.csv");
    return res.send(csv);
  } catch (err) {
    return error(res);
  }
};

/** POST /subscribers/bulk { action: "delete" | "unsubscribe" | "activate", ids } */
export const bulkSubscribers = async (req, res) => {
  const { action, ids, error: invalid } = parseBulk(req.body, ["delete", "unsubscribe", "activate"]);
  if (invalid) return badRequest(res, invalid);
  try {
    const count = await Subscribers.bulk(action, ids);
    const verb = { delete: "deleted", unsubscribe: "unsubscribed", activate: "re-activated" }[action];
    return success(res, `${count} subscriber${count === 1 ? "" : "s"} ${verb}`, { count });
  } catch (err) {
    logger.error("Bulk subscribers error:", err);
    return error(res);
  }
};
