// Delivers every contact message and M&E submission to the NSSEC inbox
// (ADMIN_EMAIL, falling back to GMAIL_USER) — reliably:
//   • sent right away on submission;
//   • delivery is recorded (admin_notified_at); failures are retried every
//     10 minutes, so nothing is lost if Gmail or the network hiccups;
//   • anything never delivered (e.g. from before this existed) is sent too.
// Contact emails set Reply-To to the sender, so staff reply straight from Gmail.
import { emailLayout } from "../templates/layout.js";
import { sendEmail } from "../../config/mailer.js";
import { query } from "../../config/db.js";
import logger from "../../utils/logger.js";

const MAX_ATTEMPTS = 10;
const RETRY_EVERY_MS = 10 * 60 * 1000;

const inbox = () => process.env.ADMIN_EMAIL || process.env.GMAIL_USER;
const dashboardUrl = () => (process.env.DASHBOARD_URL || process.env.CLIENT_URL || "https://nssec.gov.ng").replace(/\/+$/, "");

/** Everything user-supplied is escaped before it goes into the email. */
const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const fmtDate = (d) => new Date(d).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" });

/** One clean line of text, cut on a word boundary (for subjects and previews). */
const oneLine = (v, max) => {
  const t = String(v ?? "").replace(/\s+/g, " ").trim();
  return t.length <= max ? t : `${t.slice(0, max).replace(/\s+\S*$/, "")}…`;
};

const row = (label, value) =>
  value === undefined || value === null || value === ""
    ? ""
    : `<tr><td style="padding:8px 12px 8px 0;font-size:13px;color:#718096;white-space:nowrap;vertical-align:top;">${label}</td>
           <td style="padding:8px 0;font-size:14px;color:#1a202c;">${value}</td></tr>`;

// ── Contact message ──────────────────────────────────────────────────────────
function contactEmail(c) {
  const html = emailLayout({
    title: `New message: ${esc(c.subject)}`,
    preheader: esc(oneLine(c.message, 140)),
    content: `
      <h1 class="title">New contact message</h1>
      <p class="text">Sent through the NSSEC website contact form. <strong>Reply to this email</strong> to answer ${esc(c.name)} directly.</p>
      <table style="width:100%;border-collapse:collapse;margin:8px 0 18px;">
        ${row("From", `${esc(c.name)} &lt;<a href="mailto:${esc(c.email)}" style="color:#1a9999;">${esc(c.email)}</a>&gt;`)}
        ${row("Subject", `<strong>${esc(c.subject)}</strong>`)}
        ${row("Received", esc(fmtDate(c.created_at)))}
      </table>
      <div style="background:#f7fafc;border-left:4px solid #24c2c2;border-radius:8px;padding:16px 18px;font-size:15px;line-height:1.7;color:#2d3748;white-space:pre-wrap;">${esc(c.message)}</div>
      <div class="btn-wrap" style="margin-top:26px;">
        <a href="${dashboardUrl()}/dashboard/contacts" class="btn">Open in dashboard</a>
      </div>`,
  });
  return {
    to: inbox(),
    // Inbox list reads: "Ada Obi · NSSEC Website" — "Ada Obi — Admission enquiry…" — <message preview>
    subject: `${oneLine(c.name, 40)} — ${oneLine(c.subject, 70)}`,
    fromName: `${oneLine(c.name, 40)} · NSSEC Website`,
    channel: "inbox",
    html,
    replyTo: c.email, // "Reply" goes to the person who wrote in
  };
}

// ── M&E submission ───────────────────────────────────────────────────────────
function mandEEmail(s) {
  const isPdf = s.submission_type === "pdf";
  const html = emailLayout({
    title: `New M&E submission: ${esc(s.school_name)}`,
    preheader: esc(oneLine(`${isPdf ? "PDF" : "Online"} M&E form${s.evaluator_name ? ` · Evaluator: ${s.evaluator_name}` : ""}${s.lga ? ` · ${s.lga} LGA` : ""}`, 140)),
    content: `
      <h1 class="title">New M&amp;E submission</h1>
      <p class="text">A school Monitoring &amp; Evaluation form was submitted on the NSSEC website.</p>
      <table style="width:100%;border-collapse:collapse;margin:8px 0 18px;">
        ${row("School", `<strong>${esc(s.school_name)}</strong>`)}
        ${row("State / LGA", esc([s.state, s.lga].filter(Boolean).join(" · ")))}
        ${row("School email", s.school_email ? `<a href="mailto:${esc(s.school_email)}" style="color:#1a9999;">${esc(s.school_email)}</a>` : "")}
        ${row("Principal", esc([s.principal_name, s.principal_phone].filter(Boolean).join(" · ")))}
        ${row("Evaluator", esc(s.evaluator_name))}
        ${row("Visit date", s.visit_date ? esc(new Date(s.visit_date).toLocaleDateString("en-NG", { dateStyle: "medium" })) : "")}
        ${row("Format", isPdf ? "PDF upload" : "Online web form")}
        ${row("Received", esc(fmtDate(s.created_at)))}
        ${row("Reference", `<code>${esc(s.id)}</code>`)}
      </table>
      <div class="btn-wrap" style="margin-top:8px;">
        ${isPdf && s.pdf_url ? `<a href="${esc(s.pdf_url)}" class="btn" style="margin-right:8px;">Download PDF</a>` : ""}
        <a href="${dashboardUrl()}/dashboard/mande" class="btn">Review in dashboard</a>
      </div>`,
  });
  return {
    to: inbox(),
    subject: `${oneLine(s.school_name, 50)}${s.state ? `, ${s.state}` : ""} — M&E submission${isPdf ? " (PDF)" : ""}`,
    fromName: `${oneLine(s.school_name, 40)} · NSSEC M&E`,
    channel: "inbox",
    html,
    ...(s.school_email && { replyTo: s.school_email }),
  };
}

// ── Delivery with tracking ───────────────────────────────────────────────────
const KINDS = {
  contact: { table: "contacts", build: contactEmail },
  mande: { table: "mande_submissions", build: mandEEmail },
};

async function deliver(kind, id) {
  const { table, build } = KINDS[kind];
  const { rows } = await query(`select * from ${table} where id = $1 and admin_notified_at is null`, [id]);
  if (!rows[0]) return false; // already delivered (or deleted)
  try {
    await sendEmail(build(rows[0]));
    await query(`update ${table} set admin_notified_at = now(), admin_notify_attempts = admin_notify_attempts + 1 where id = $1`, [id]);
    return true;
  } catch (err) {
    await query(`update ${table} set admin_notify_attempts = admin_notify_attempts + 1 where id = $1`, [id]).catch(() => {});
    logger.warn(`[inbox] ${kind} ${id} not delivered yet (will retry): ${err.message}`);
    return false;
  }
}

/** Fire-and-forget hooks used by the controllers right after a submission. */
export const deliverContactToInbox = (id) => deliver("contact", String(id)).catch(() => false);
export const deliverMandEToInbox = (id) => deliver("mande", String(id)).catch(() => false);

/** Send everything not yet delivered (oldest first). Returns { sent, failed }. */
export async function deliverPendingToInbox({ limit = 50 } = {}) {
  let sent = 0;
  let failed = 0;
  if (!inbox()) return { sent, failed };
  for (const [kind, { table }] of Object.entries(KINDS)) {
    const { rows } = await query(
      `select id from ${table} where admin_notified_at is null and admin_notify_attempts < $1 order by created_at limit $2`,
      [MAX_ATTEMPTS, limit]
    );
    for (const { id } of rows) {
      (await deliver(kind, id)) ? sent++ : failed++;
      await new Promise((r) => setTimeout(r, 400)); // be gentle with Gmail's rate limits
    }
  }
  if (sent || failed) logger.info(`[inbox] delivered ${sent} pending item(s) to ${inbox()}${failed ? `, ${failed} will retry` : ""}`);
  return { sent, failed };
}

let timer = null;
/** Background safety net: catch up shortly after boot, then every 10 minutes. */
export function startInboxDeliveryLoop() {
  if (timer) return;
  const run = () => deliverPendingToInbox().catch((err) => logger.error(`[inbox] retry loop: ${err.message}`));
  setTimeout(run, 20_000).unref();
  timer = setInterval(run, RETRY_EVERY_MS);
  timer.unref();
}

/** Render an inbox email without sending (used for previews/tests). */
export const buildInboxEmail = (kind, row) => KINDS[kind].build(row);
