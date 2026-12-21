// Single outbound-email entry point for the whole API.
//
//   1. Gmail SMTP (GMAIL_USER + GMAIL_APP_PASSWORD) — delivers to any address.
//   2. Resend (RESEND_API_KEY) — automatic fallback. Only delivers to arbitrary
//      recipients once EMAIL_FROM's domain (nssec.gov.ng) is verified in Resend.
//
// Callers just `await sendEmail({ to, subject, html, replyTo })`.
import nodemailer from "nodemailer";
import { Resend } from "resend";
import logger from "../utils/logger.js";

const gmailConfigured = () => Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
const resendConfigured = () => Boolean(process.env.RESEND_API_KEY);

// A fresh connection per message: pooled connections sit idle between logins and
// get reset by Gmail (ECONNRESET after ~40s), which stalled the first send.
// Tight timeouts keep a slow SMTP handshake from holding a login open.
const gmailTransport = () =>
  nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
  });

const TRANSIENT = new Set(["ECONNRESET", "ETIMEDOUT", "ESOCKET", "ECONNECTION", "EPIPE", "ECONNREFUSED", "EAI_AGAIN"]);
const isTransient = (err) => TRANSIENT.has(err?.code) || /ECONNRESET|socket|timeout/i.test(err?.message || "");

let resend;
const resendClient = () => (resend ??= new Resend(process.env.RESEND_API_KEY));

const toList = (to) => (Array.isArray(to) ? to : [to]).filter(Boolean);
const senderName = () => process.env.EMAIL_FROM_NAME || "NSSEC";
const safeName = (name) => String(name || "").replace(/[\r\n"<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 70);

async function viaGmail({ to, subject, html, replyTo, fromName }) {
  const mail = {
    from: `"${safeName(fromName) || senderName()}" <${process.env.GMAIL_USER}>`,
    to: toList(to).join(", "),
    subject,
    html,
    replyTo: replyTo || process.env.EMAIL_REPLY_TO || process.env.GMAIL_USER,
  };
  try {
    const info = await gmailTransport().sendMail(mail);
    return { provider: "gmail", id: info.messageId };
  } catch (err) {
    if (!isTransient(err)) throw err;
    logger.warn(`Gmail transient error (${err.code || err.message}) — retrying once`);
    const info = await gmailTransport().sendMail(mail);
    return { provider: "gmail", id: info.messageId };
  }
}

async function viaResend({ to, subject, html, replyTo, fromName, fromAddress }) {
  const from = fromAddress
    ? `${safeName(fromName) || senderName()} <${fromAddress}>`
    : process.env.EMAIL_FROM || `${senderName()} <noreply@nssec.gov.ng>`;
  const { data, error } = await resendClient().emails.send({
    from,
    to: toList(to),
    subject,
    html,
    reply_to: replyTo || process.env.EMAIL_REPLY_TO,
  });
  if (error) throw new Error(error.message);
  return { provider: "resend", id: data?.id };
}

// ── Website sender identity for inbox alerts ────────────────────────────────
// Gmail labels mail from your own address as "me", so alerts sent from the NSSEC
// Gmail *to* the NSSEC Gmail can't show who wrote in. Once the website domain is
// verified in Resend, inbox alerts go out as "Ada Obi · NSSEC Website" <website@…>
// instead. Verification is checked at startup and hourly — no code change needed.
const INBOX_FROM_ADDRESS = () => process.env.INBOX_FROM_ADDRESS || "website@nssec.gov.ng";
let websiteDomainVerified = false;

export async function refreshWebsiteSenderStatus() {
  if (!resendConfigured()) return false;
  const domain = INBOX_FROM_ADDRESS().split("@")[1];
  try {
    const { data } = await resendClient().domains.list();
    const match = (data?.data || []).find((d) => d.name === domain);
    const verified = match?.status === "verified";
    if (verified !== websiteDomainVerified) {
      logger.info(`Email: website sender ${INBOX_FROM_ADDRESS()} ${verified ? "is verified — inbox alerts will show the sender's name" : "not verified yet — inbox alerts use Gmail"}`);
    }
    websiteDomainVerified = verified;
  } catch (err) {
    logger.warn(`Email: could not check Resend domain status — ${err.message}`);
  }
  return websiteDomainVerified;
}

export const websiteSenderReady = () => websiteDomainVerified;

/**
 * Send an email.
 *   fromName  display name to use (e.g. "Ada Obi · NSSEC Website")
 *   channel   "inbox" → alert to the NSSEC inbox: prefers the verified website sender
 */
export async function sendEmail(message) {
  if (!toList(message.to).length) throw new Error("sendEmail: no recipient");

  const providers = [];
  if (message.channel === "inbox" && websiteDomainVerified) {
    providers.push((m) => viaResend({ ...m, fromAddress: INBOX_FROM_ADDRESS() }));
  }
  if (gmailConfigured()) providers.push(viaGmail);
  if (resendConfigured() && !(message.channel === "inbox" && websiteDomainVerified)) providers.push(viaResend);
  if (!providers.length) throw new Error("No email provider configured (set GMAIL_USER/GMAIL_APP_PASSWORD)");

  let lastError;
  for (const send of providers) {
    try {
      const result = await send(message);
      logger.info(`Email sent via ${result.provider} to ${toList(message.to).join(", ")}: ${message.subject}`);
      return result;
    } catch (err) {
      lastError = err;
      logger.warn(`Email via ${send === viaGmail ? "gmail" : "resend"} failed: ${err.message}`);
    }
  }
  logger.error(`Email send failed: ${lastError.message}`);
  throw lastError;
}

/** Startup check: confirms SMTP credentials without sending anything. */
export async function verifyMailer() {
  refreshWebsiteSenderStatus();
  setInterval(refreshWebsiteSenderStatus, 60 * 60 * 1000).unref();
  if (!gmailConfigured()) {
    logger.warn("Email: GMAIL_USER/GMAIL_APP_PASSWORD not set — falling back to Resend only.");
    return false;
  }
  try {
    await gmailTransport().verify();
    logger.info(`Email: Gmail SMTP ready (${process.env.GMAIL_USER})`);
    return true;
  } catch (err) {
    logger.error(`Email: Gmail SMTP login failed — ${err.message}`);
    return false;
  }
}
