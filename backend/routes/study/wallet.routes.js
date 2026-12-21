// This file sends Study Section wallet ledger URLs to wallet.controller.
import { Router } from "express";
import { asyncHandler } from "../../middleware/index.js";
import { requireLogin } from "../../middleware/auth.middleware.js";
import { getMyWallet } from "../../controllers/study/wallet.controller.js";

const router = Router();
router.use(requireLogin);

// ===== FEATURE: Study Section wallet ledger routes - START =====
router.get("/", asyncHandler(getMyWallet));
// ===== FEATURE: Study Section wallet ledger routes - END =====

export default router;
