// This file sends Study Section helper availability URLs to availability.controller.
import { Router } from "express";
import { asyncHandler } from "../../middleware/index.js";
import { requireLogin } from "../../middleware/auth.middleware.js";
import { getAvailability, saveAvailability } from "../../controllers/study/availability.controller.js";

const router = Router();
router.use(requireLogin);

// ===== FEATURE: Study Section availability routes (FN 4.2) - START =====
router.get("/", asyncHandler(getAvailability));
router.put("/", asyncHandler(saveAvailability));
// ===== FEATURE: Study Section availability routes (FN 4.2) - END =====

export default router;
