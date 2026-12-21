import { Router } from "express";
import {
  getPublications, getPublicationSlugs, getPublication,
  createPublication, updatePublication, deletePublication,
  trackView, trackDownload, getPublicationStats,
} from "../controllers/publicationController.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { auditMiddleware } from "../middleware/audit.js";
import { uploadFieldsToDisk, handleUploadError } from "../middleware/upload.js";
import { uploadLimiter, counterLimiter } from "../middleware/rateLimiter.js";

const router = Router();

const PUBLICATION_FIELDS = [
  { name: "file", maxCount: 1 },
  { name: "coverImage", maxCount: 1 },
];

const ALLOWED_MIMES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "image/jpeg", "image/png", "image/webp",
];

// Raw intake ceiling, well above the 50MB stored-size limit — large PDFs get
// compressed server-side before that limit is actually enforced (see
// publicationController.js).
const MAX_RAW_UPLOAD_BYTES = 200 * 1024 * 1024; // 200MB

// ── Public routes ─────────────────────────────────────────────────────────────
router.get("/", getPublications);
router.get("/slugs", getPublicationSlugs);
router.get("/stats", authenticate, requireRole("superAdmin", "admin", "editor", "viewer"), getPublicationStats);
router.get("/:slug", getPublication);
router.post("/:id/view", counterLimiter, trackView);
router.post("/:id/download", counterLimiter, trackDownload);

// ── Admin routes ──────────────────────────────────────────────────────────────
router.post(
  "/",
  authenticate,
  requireRole("superAdmin", "admin", "editor"),
  uploadLimiter,
  uploadFieldsToDisk(PUBLICATION_FIELDS, ALLOWED_MIMES, MAX_RAW_UPLOAD_BYTES),
  handleUploadError,
  auditMiddleware("CREATE", "publication"),
  createPublication
);

router.patch(
  "/:id",
  authenticate,
  requireRole("superAdmin", "admin", "editor"),
  uploadLimiter,
  uploadFieldsToDisk(PUBLICATION_FIELDS, ALLOWED_MIMES, MAX_RAW_UPLOAD_BYTES),
  handleUploadError,
  auditMiddleware("UPDATE", "publication"),
  updatePublication
);

router.delete(
  "/:id",
  authenticate,
  requireRole("superAdmin", "admin"),
  auditMiddleware("DELETE", "publication"),
  deletePublication
);

export default router;
