import {
  notifyNewPressRelease,
  notifyNewNssecNews,
  notifyNewPublication,
  notifyNewSubscriber,
  notifyContactForm,
} from "@/lib/server/emailService";
import { rejectMethod } from "@/lib/server/apiHelpers";

const HANDLERS = {
  "press-release": notifyNewPressRelease,
  "nssec-news": notifyNewNssecNews,
  publication: notifyNewPublication,
  subscriber: notifyNewSubscriber,
  contact: notifyContactForm,
};

// POST /api/email/notify  { type, data }
export default async function handler(req, res) {
  if (rejectMethod(req, res, ["POST"])) return;
  try {
    const { type, data } = req.body || {};
    const notify = HANDLERS[type];
    if (!notify) return res.status(400).json({ error: `Unknown notification type: ${type}` });
    await notify(data);
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("[notify]", err);
    return res.status(500).json({ error: err.message });
  }
}
