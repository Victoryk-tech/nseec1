import "dotenv/config";
import app from "./app.js";
import connectDB, { closeDB } from "./config/db.js";
import logger from "./utils/logger.js";
import { verifyMailer } from "./config/mailer.js";
import { startInboxDeliveryLoop } from "./emails/services/adminInbox.js";

const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();
  verifyMailer(); // logs whether login codes / notifications can be emailed
  startInboxDeliveryLoop(); // contact + M&E emails to the NSSEC inbox, with retries
  const server = app.listen(PORT, () => {
    logger.info(`NSSEC Dashboard Server running on port ${PORT} [${process.env.NODE_ENV || "development"}]`);
  });

  // Node's http.Server defaults to a 5-minute requestTimeout, which is fine
  // for normal API calls but too short for large publication uploads —
  // compressing a big scanned PDF (Ghostscript) can legitimately take
  // several minutes. Disabled here since this is an internal, auth-gated
  // server already protected by uploadLimiter, not a public-facing API
  // that needs this as a DoS safeguard.
  server.requestTimeout = 0;

  server.on("error", (err) => {
    logger.error("Server error:", err);
  });

  const shutdown = (signal) => {
    logger.info(`${signal} received — shutting down gracefully`);
    server.close(async () => {
      logger.info("HTTP server closed");
      await closeDB().catch(() => {});
      process.exit(0);
    });
    setTimeout(() => {
      logger.error("Force exit after timeout");
      process.exit(1);
    }, 10000);
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("unhandledRejection", (reason) => {
    logger.error("Unhandled Rejection:", reason);
    server.close(() => process.exit(1));
  });
};

start();
