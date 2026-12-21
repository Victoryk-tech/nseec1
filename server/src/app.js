import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import morgan from "morgan";

import { apiLimiter } from "./middleware/rateLimiter.js";
import { error } from "./utils/response.js";
import logger from "./utils/logger.js";

import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/users.js";
import subscriberRoutes from "./routes/subscribers.js";
import contactRoutes from "./routes/contacts.js";
import auditRoutes from "./routes/audit.js";
import dashboardRoutes from "./routes/dashboard.js";
import notificationRoutes from "./routes/notifications.js";
import publicationRoutes from "./routes/publications.js";
import galleryRoutes from "./routes/gallery.js";
import mandERoutes from "./routes/mandE.js";
import postRoutes from "./routes/posts.js";
import schoolRoutes from "./routes/schools.js";

const app = express();
const isProd = process.env.NODE_ENV === "production";

// Behind Render / a load balancer: trust the first proxy hop so rate limits
// key on the real client IP (not the proxy's) and secure cookies work.
app.set("trust proxy", 1);
app.disable("x-powered-by");

/* -------------------------------------------------------------------------- */
/*                                  SECURITY                                  */
/* -------------------------------------------------------------------------- */

app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },
  })
);

// Comma-separated env variable:
// CORS_ORIGINS=https://www.nssec.gov.ng,https://nssec.gov.ng,http://localhost:3000,http://localhost:3001

const allowedOrigins = (
  process.env.CORS_ORIGINS ||
  "https://www.nssec.gov.ng,https://nssec.gov.ng,http://localhost:3000,http://localhost:3001"
)
  .split(",")
  .map((origin) => origin.trim());

app.use(
  cors({
    origin(origin, callback) {
      // Allow Postman, curl, server-to-server
      if (!origin) {
        return callback(null, true);
      }

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      logger.warn(`Blocked by CORS: ${origin}`);

      const err = new Error("Origin not allowed");
      err.status = 403;
      return callback(err);
    },

    credentials: true,

    methods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS",
    ],

    allowedHeaders: [
      "Content-Type",
      "Authorization",
    ],
  })
);

/* -------------------------------------------------------------------------- */
/*                              BODY + COOKIES                                */
/* -------------------------------------------------------------------------- */

// JSON bodies are form fields / rich-text posts — files go through multer.
app.use(express.json({ limit: "2mb" }));

app.use(
  express.urlencoded({
    extended: true,
    limit: "2mb",
  })
);

app.use(cookieParser());

app.use(compression());

/* -------------------------------------------------------------------------- */
/*                                  LOGGING                                   */
/* -------------------------------------------------------------------------- */

app.use(
  morgan("combined", {
    stream: {
      write: (msg) => logger.http(msg.trim()),
    },
  })
);

/* -------------------------------------------------------------------------- */
/*                               RATE LIMITING                                */
/* -------------------------------------------------------------------------- */

app.use("/api", apiLimiter);

/* -------------------------------------------------------------------------- */
/*                               HEALTH CHECK                                 */
/* -------------------------------------------------------------------------- */

app.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

/* -------------------------------------------------------------------------- */
/*                                   ROUTES                                   */
/* -------------------------------------------------------------------------- */

app.use("/api/v1/auth", authRoutes);

app.use("/api/v1/users", userRoutes);

app.use("/api/v1/subscribers", subscriberRoutes);

app.use("/api/v1/contacts", contactRoutes);

app.use("/api/v1/audit", auditRoutes);

app.use("/api/v1/dashboard", dashboardRoutes);

app.use("/api/v1/notifications", notificationRoutes);

app.use("/api/v1/publications", publicationRoutes);

app.use("/api/v1/gallery", galleryRoutes);

app.use("/api/v1/mande", mandERoutes);

app.use("/api/v1/posts", postRoutes);

app.use("/api/v1/schools", schoolRoutes);

/* -------------------------------------------------------------------------- */
/*                              ROOT API ROUTE                                */
/* -------------------------------------------------------------------------- */

app.get("/api/v1", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "NSSEC Dashboard API is running",
    version: "v1",
    timestamp: new Date().toISOString(),
  });
});

/* -------------------------------------------------------------------------- */
/*                                    404                                     */
/* -------------------------------------------------------------------------- */

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

/* -------------------------------------------------------------------------- */
/*                            GLOBAL ERROR HANDLER                            */
/* -------------------------------------------------------------------------- */

app.use((err, req, res, _next) => {
  // Malformed JSON / oversized bodies are client errors, not crashes.
  if (err.type === "entity.parse.failed") return error(res, "Malformed JSON body", 400);
  if (err.type === "entity.too.large") return error(res, "Request body too large", 413);

  const status = Number(err.status || err.statusCode) || 500;
  if (status < 500) return error(res, err.expose === false ? "Bad request" : err.message, status);

  logger.error(`Unhandled error on ${req.method} ${req.originalUrl}:`, err);
  // Don't leak internals (SQL, stack details) to clients in production.
  return error(res, isProd ? "Internal server error" : err.message || "Internal server error", 500);
});

export default app;