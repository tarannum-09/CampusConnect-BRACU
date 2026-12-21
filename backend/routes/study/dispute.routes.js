// This file sends Study Section dispute listing and admin resolution URLs to dispute.controller.
import { Router } from "express";
import { asyncHandler } from "../../middleware/index.js";
import { requireLogin } from "../../middleware/auth.middleware.js";
import * as dispute from "../../controllers/study/dispute.controller.js";
import { isStudyOrCampusAdmin } from "../../controllers/study/wallet.controller.js";
import { validateId } from "../../utils/study/validate-id.js";

const router = Router();
router.use(requireLogin);

// Checks for campus_admin or Study Section admin because shared requireRole() accepts only one role string.
function requireStudyAdmin(req, res, next) {
  if (!isStudyOrCampusAdmin(req.user)) {
    return res.status(403).json({ message: "Only Study or Campus admins can resolve disputes" });
  }
  return next();
}

// ===== FEATURE: Study Section dispute routes (FN 3.5) - START =====
router.get("/", asyncHandler(dispute.listDisputes));
router.patch("/:id/resolve", validateId("id"), requireStudyAdmin, asyncHandler(dispute.resolveDispute));
// ===== FEATURE: Study Section dispute routes (FN 3.5) - END =====

export default router;
