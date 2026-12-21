// This file sends Study Section private consultation and chat URLs to consultation.controller.
import { Router } from "express";
import { asyncHandler } from "../../middleware/index.js";
import { requireLogin } from "../../middleware/auth.middleware.js";
import * as consultation from "../../controllers/study/consultation.controller.js";
import { createRateLimiter } from "../../utils/study/rate-limit.js";
import { validateId } from "../../utils/study/validate-id.js";

const router = Router();
router.use(requireLogin);

const messagePostLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 30,
  message: "Too many messages sent. Please wait a moment before sending another.",
});

// ===== FEATURE: Study Section consultation and chat routes (FN 4.1) - START =====
router.post("/", asyncHandler(consultation.requestConsultation));
router.get("/", asyncHandler(consultation.listConsultations));
router.patch("/:id/respond", validateId("id"), asyncHandler(consultation.respondConsultation));
router.get("/:id/messages", validateId("id"), asyncHandler(consultation.getMessages));
router.post("/:id/messages", validateId("id"), messagePostLimiter, asyncHandler(consultation.postMessage));
// ===== FEATURE: Study Section consultation and chat routes (FN 4.1) - END =====

export default router;
