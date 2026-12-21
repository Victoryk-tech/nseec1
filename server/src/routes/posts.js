import { Router } from "express";
import {
  listPosts, getPost, getSlugs, trackView, getPublicTaxonomy,
  adminListPosts, adminGetPost, createPost, updatePost, deletePost, uploadPostImage,
  adminTaxonomy, createTaxonomyItem, updateTaxonomyItem, deleteTaxonomyItem,
} from "../controllers/postController.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { auditMiddleware } from "../middleware/audit.js";
import { uploadSingle, handleUploadError } from "../middleware/upload.js";
import { uploadLimiter, counterLimiter } from "../middleware/rateLimiter.js";

const router = Router();
const EDITORS = ["superAdmin", "admin", "editor"];
const IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

// ── Admin (declared first so /admin/* never matches /:type/:slug) ────────────
const admin = Router();
admin.use(authenticate);
admin.get("/posts", requireRole(...EDITORS, "viewer"), adminListPosts);
admin.get("/posts/:id", requireRole(...EDITORS, "viewer"), adminGetPost);
admin.post("/posts", requireRole(...EDITORS), auditMiddleware("CREATE", "post", (_req, body) => body?.data?.post?._id), createPost);
admin.patch("/posts/:id", requireRole(...EDITORS), auditMiddleware("UPDATE", "post"), updatePost);
admin.delete("/posts/:id", requireRole("superAdmin", "admin"), auditMiddleware("DELETE", "post"), deletePost);
admin.post("/upload-image", requireRole(...EDITORS), uploadLimiter, uploadSingle("image", IMAGE_MIMES), handleUploadError,
  auditMiddleware("UPLOAD", "post-image"), uploadPostImage);

admin.get("/taxonomy", requireRole(...EDITORS, "viewer"), adminTaxonomy);
admin.post("/taxonomy/:kind", requireRole(...EDITORS), auditMiddleware("CREATE", "taxonomy"), createTaxonomyItem);
admin.patch("/taxonomy/:kind/:id", requireRole(...EDITORS), auditMiddleware("UPDATE", "taxonomy"), updateTaxonomyItem);
admin.delete("/taxonomy/:kind/:id", requireRole("superAdmin", "admin"), auditMiddleware("DELETE", "taxonomy"), deleteTaxonomyItem);

router.use("/admin", admin);

// ── Public ───────────────────────────────────────────────────────────────────
router.get("/", listPosts);                 // ?type=news|press-release&category=&tag=&search=&page=
router.get("/slugs", getSlugs);             // ?type=…  (sitemap / static paths)
router.get("/taxonomy", getPublicTaxonomy); // categories + tags in use
router.post("/:id/view", counterLimiter, trackView);
router.get("/:type/:slug", getPost);

export default router;
