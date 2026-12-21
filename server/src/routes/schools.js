import { Router } from "express";
import {
  listSchools, listStates, createSchool, updateSchool, deleteSchool, importSchools,
} from "../controllers/schoolController.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { auditMiddleware } from "../middleware/audit.js";

const router = Router();

// Admin
const admin = Router();
admin.use(authenticate, requireRole("superAdmin", "admin", "editor"));
admin.get("/", listSchools);
admin.post("/", auditMiddleware("CREATE", "school"), createSchool);
admin.post("/import", auditMiddleware("BULK_ACTION", "school"), importSchools);
admin.patch("/:id", auditMiddleware("UPDATE", "school"), updateSchool);
admin.delete("/:id", requireRole("superAdmin", "admin"), auditMiddleware("DELETE", "school"), deleteSchool);
router.use("/admin", admin);

// Public directory
router.get("/", listSchools);       // ?state=&search=&ownership=&page=&limit=
router.get("/states", listStates);

export default router;
