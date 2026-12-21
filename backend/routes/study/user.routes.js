// This file sends Study trust score and user rating URLs to user.controller.
import { Router } from "express";
import { asyncHandler } from "../../middleware/index.js";
import { requireLogin } from "../../middleware/auth.middleware.js";
import { getTrustScore, getUserRatings } from "../../controllers/study/user.controller.js";
import { validateId } from "../../utils/study/validate-id.js";

const router = Router();
router.use(requireLogin);

// ===== FEATURE: Study Section user trust routes - START =====
router.get("/:id/trust", validateId("id"), asyncHandler(getTrustScore));
router.get("/:id/ratings", validateId("id"), asyncHandler(getUserRatings));
// ===== FEATURE: Study Section user trust routes - END =====

export default router;
