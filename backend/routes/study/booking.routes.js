// This file sends Study Section booking URLs to booking.controller.
import { Router } from "express";
import { asyncHandler } from "../../middleware/index.js";
import { requireLogin } from "../../middleware/auth.middleware.js";
import * as booking from "../../controllers/study/booking.controller.js";
import { validateId } from "../../utils/study/validate-id.js";

const router = Router();
router.use(requireLogin);

// ===== FEATURE: Study Section booking routes (FN 4.2) - START =====
router.get("/", asyncHandler(booking.listBookings));
router.post("/", asyncHandler(booking.createBooking));
router.patch("/:id/reschedule", validateId("id"), asyncHandler(booking.rescheduleBooking));
router.patch("/:id/cancel", validateId("id"), asyncHandler(booking.cancelBooking));
// ===== FEATURE: Study Section booking routes (FN 4.2) - END =====

export default router;
