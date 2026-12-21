import { Router } from "express";
import { getContacts, getContact, updateContact, deleteContact, getContactStats, submitContact, bulkContacts } from "../controllers/contactController.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { auditMiddleware } from "../middleware/audit.js";
import { submitContactValidator, updateContactValidator } from "../validators/contactValidator.js";
import { validate } from "../utils/validate.js";
import { formLimiter } from "../middleware/rateLimiter.js";

const router = Router();

// Public — website contact form
router.post("/submit", formLimiter, submitContactValidator, validate, submitContact);

router.use(authenticate);

router.get("/", requireRole("superAdmin", "admin", "editor", "viewer"), getContacts);
router.get("/stats", requireRole("superAdmin", "admin", "editor", "viewer"), getContactStats);
router.post("/bulk", requireRole("superAdmin", "admin", "editor"), auditMiddleware("BULK_ACTION", "contact"), bulkContacts);
router.get("/:id", requireRole("superAdmin", "admin", "editor", "viewer"), auditMiddleware("READ", "contact"), getContact);
router.patch("/:id", requireRole("superAdmin", "admin", "editor"), updateContactValidator, validate, auditMiddleware("UPDATE", "contact"), updateContact);
router.delete("/:id", requireRole("superAdmin", "admin"), auditMiddleware("DELETE", "contact"), deleteContact);

export default router;
