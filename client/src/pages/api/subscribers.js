import { createClient } from "@sanity/client";
import nodemailer from "nodemailer";
import { rejectMethod } from "@/lib/server/apiHelpers";

const client = createClient({
  projectId: process.env.SANITY_PROJECT_ID,
  dataset: process.env.SANITY_DATASET,
  apiVersion: "2023-09-23",
  token: process.env.SANITY_API_TOKEN,
  useCdn: false,
});

// POST /api/subscribers  { name?, email }
export default async function handler(req, res) {
  if (rejectMethod(req, res, ["POST"])) return;

  try {
    const { name, email } = req.body || {};
    if (!email) return res.status(400).json({ error: "Email is required" });

    // 1. Save subscriber in Sanity
    await client.create({ _type: "subscribers", name: name || "", email });

    // 2. Configure mailer
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
    });

    // 3. Welcome email to the subscriber
    await transporter.sendMail({
      from: `"NSSEC" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "Welcome to NSSEC 🎉",
      html: `
        <h2>Welcome${name ? `, ${name}` : ""}!</h2>
        <p>Thank you for subscribing to the NSSEC newsletter.</p>
        <p>The NSSEC remains committed to enhancing the quality of senior secondary education nationwide. You'll receive updates on our programmes, policy developments, and educational initiatives.</p>
        <p>Visit us at <a href="https://nssec.gov.ng">nssec.gov.ng</a></p>
      `,
    });

    // 4. Notify the admin inbox
    await transporter.sendMail({
      from: `"NSSEC" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_USER,
      subject: "New Subscriber 🚀",
      text: `New subscriber:\nName: ${name || "Not provided"}\nEmail: ${email}`,
    });

    return res.status(200).json({ success: true, message: "Subscribed successfully" });
  } catch (error) {
    console.error("Subscribe error:", error);
    return res.status(500).json({ error: "Something went wrong" });
  }
}
