import * as Contacts from "../repositories/contactRepository.js";
import { success, created, error, notFound, badRequest, forbidden } from "../utils/response.js";
import { parseBulk } from "../utils/bulk.js";
import { paginate, paginatedResponse } from "../utils/pagination.js";
import { sendContactConfirmationEmail } from "../emails/services/contactEmail.js";
import { deliverContactToInbox } from "../emails/services/adminInbox.js";
import { notifyRoles } from "../utils/notificationHelper.js";
import logger from "../utils/logger.js";

export const submitContact = async (req, res) => {
  const { name, email, subject, message } = req.body;
  try {
    const contact = await Contacts.create({
      name,
      email,
      subject,
      message,
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });

    // Confirmation to sender
    sendContactConfirmationEmail({ name, email, subject }).catch((err) =>
      logger.error("Contact confirmation email failed:", err.message)
    );

    // Full message to the NSSEC inbox (tracked + retried until delivered).
    deliverContactToInbox(contact._id);

    // Dashboard notification for all admins
    notifyRoles(["superAdmin", "admin"], {
      type: "CONTACT_RECEIVED",
      title: "New Contact Message",
      message: `${name} sent a message — "${subject}"`,
      link: "/dashboard/contacts",
      actorName: name,
      resource: "contact",
      resourceId: String(contact._id),
    }).catch(() => {});

    logger.info(`[CONTACT] New submission from ${email} — subject: "${subject}"`);
    return created(
      res,
      "Your message has been received. We'll get back to you within 2–3 business days.",
      { id: contact._id }
    );
  } catch (err) {
    logger.error("Submit contact error:", err);
    return error(res);
  }
};

export const getContacts = async (req, res) => {
  try {
    const { page, limit, skip } = paginate(req.query);
    const { data, total } = await Contacts.list(
      { status: req.query.status, priority: req.query.priority, search: req.query.search },
      { limit, skip }
    );

    return success(res, "Contacts retrieved", paginatedResponse(data, total, page, limit));
  } catch (err) {
    logger.error("Get contacts error:", err);
    return error(res);
  }
};

export const getContact = async (req, res) => {
  try {
    const contact = await Contacts.getAndMarkRead(req.params.id);

    if (!contact) return notFound(res, "Contact not found");
    return success(res, "Contact retrieved", { contact });
  } catch (err) {
    return error(res);
  }
};

export const updateContact = async (req, res) => {
  try {
    const contact = await Contacts.update(req.params.id, req.body);
    if (!contact) return notFound(res, "Contact not found");
    return success(res, "Contact updated", { contact });
  } catch (err) {
    return error(res);
  }
};

export const deleteContact = async (req, res) => {
  try {
    const deleted = await Contacts.remove(req.params.id);
    if (!deleted) return notFound(res, "Contact not found");
    return success(res, "Contact deleted");
  } catch (err) {
    return error(res);
  }
};

export const getContactStats = async (req, res) => {
  try {
    const s = await Contacts.stats();
    return success(res, "Contact stats", {
      total: s.total, new: s.new, read: s.read, replied: s.replied, archived: s.archived,
    });
  } catch (err) {
    return error(res);
  }
};

/** POST /contacts/bulk { action: "delete" | "read" | "new" | "archived", ids } */
export const bulkContacts = async (req, res) => {
  const { action, ids, error: invalid } = parseBulk(req.body, ["delete", "read", "new", "archived"]);
  if (invalid) return badRequest(res, invalid);
  if (action === "delete" && !["superAdmin", "admin"].includes(req.user.role)) {
    return forbidden(res, "Only admins can delete messages");
  }
  try {
    const count = await Contacts.bulk(action, ids);
    const verb = action === "delete" ? "deleted" : action === "archived" ? "archived" : `marked as ${action}`;
    return success(res, `${count} message${count === 1 ? "" : "s"} ${verb}`, { count });
  } catch (err) {
    logger.error("Bulk contacts error:", err);
    return error(res);
  }
};
