// This file sends Study Section admin settings URLs to wallet.controller.
import { Router } from "express";
import { asyncHandler } from "../../middleware/index.js";
import { requireLogin } from "../../middleware/auth.middleware.js";
import { getCommission, updateCommission } from "../../controllers/study/wallet.controller.js";

const router = Router();
router.use(requireLogin);

// ===== FEATURE: Study Section admin commission routes - START =====
router.get("/commission", asyncHandler(getCommission));
router.put("/commission", asyncHandler(updateCommission));
// ===== FEATURE: Study Section admin commission routes - END =====

export default router;
