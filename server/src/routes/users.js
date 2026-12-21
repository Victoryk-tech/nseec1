import { Router } from "express";
import { getUsers, getUser, createUser, updateUser, deleteUser, uploadAvatar, updateMe } from "../controllers/userController.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { auditMiddleware } from "../middleware/audit.js";
import { uploadSingle, handleUploadError } from "../middleware/upload.js";
import { createUserValidator, updateUserValidator, updateMeValidator } from "../validators/userValidator.js";
import { validate } from "../utils/validate.js";
import { uploadLimiter } from "../middleware/rateLimiter.js";

// Avatars: raster images only (no SVG — it can carry script).
const AVATAR_MIMES = ["image/jpeg", "image/png", "image/webp"];

const router = Router();
router.use(authenticate);

// Own profile (any signed-in role) — declared before /:id.
router.patch("/me", updateMeValidator, validate, auditMiddleware("UPDATE", "profile"), updateMe);

router.get("/", requireRole("superAdmin", "admin"), auditMiddleware("READ", "users"), getUsers);
router.get("/:id", requireRole("superAdmin", "admin"), getUser);
router.post("/", requireRole("superAdmin", "admin"), createUserValidator, validate, auditMiddleware("CREATE", "users"), createUser);
router.patch("/:id", requireRole("superAdmin", "admin"), updateUserValidator, validate, auditMiddleware("UPDATE", "users"), updateUser);
router.delete("/:id", requireRole("superAdmin"), auditMiddleware("DELETE", "users"), deleteUser);
router.post("/me/avatar", uploadLimiter, uploadSingle("avatar", AVATAR_MIMES), handleUploadError, auditMiddleware("UPLOAD", "avatar"), uploadAvatar);

export default router;
