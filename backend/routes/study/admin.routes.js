// This file sends Study Section admin settings URLs to wallet.controller.
import { Router } from "express";
import { asyncHandler } from "../../middleware/index.js";
import { requireLogin } from "../../middleware/auth.middleware.js";
import { getAdminSales, getCommission, updateCommission } from "../../controllers/study/wallet.controller.js";

const router = Router();
router.use(requireLogin);

// ===== FEATURE: Study Section admin commission & sales routes - START =====
router.get("/commission", asyncHandler(getCommission));
router.put("/commission", asyncHandler(updateCommission));
router.get("/sales", asyncHandler(getAdminSales));
// ===== FEATURE: Study Section admin commission & sales routes - END =====

export default router;
