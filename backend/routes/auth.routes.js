// This router provides shared student codes, demo login, admin login, and verification.
import { Router } from "express";
import { registerAdmin, login, pendingAdmins, approveAdmin, rejectAdmin } from "../controllers/auth.controller.js";
import { requestCode, verifyCode } from "../controllers/student-auth.controller.js";
import { demoLogin } from "../controllers/demo-auth.controller.js";
import { requireLogin, requireRole } from "../middleware/auth.middleware.js";

const router = Router();

// ===== FEATURE: Student email-code registration and login - START =====
router.post("/auth/request-code", requestCode);
router.post("/auth/verify-code", verifyCode);
// ===== FEATURE: Student email-code registration and login - END =====

// ===== FEATURE: Demo student login - START =====
router.post("/auth/demo-login", demoLogin);
// ===== FEATURE: Demo student login - END =====

// ===== FEATURE: Admin registration, login, and approval - START =====
router.post("/auth/register/admin", registerAdmin);
router.post("/auth/login", login);
router.get("/auth/admins/pending", requireLogin, requireRole("campus_admin"), pendingAdmins);
router.patch("/auth/admins/:id/approve", requireLogin, requireRole("campus_admin"), approveAdmin);
router.patch("/auth/admins/:id/reject", requireLogin, requireRole("campus_admin"), rejectAdmin);
// ===== FEATURE: Admin registration, login, and approval - END =====

export default router;
