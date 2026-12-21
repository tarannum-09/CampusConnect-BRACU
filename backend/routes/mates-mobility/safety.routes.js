// This router maps Mates & Mobility safety report and in-app notification endpoints.
import { Router } from "express";
import { asyncHandler } from "../../middleware/index.js";
import { getNotifications, markAllNotificationsRead, markNotificationRead } from "../../controllers/mates-mobility/notification.controller.js";
import { createReport, getReports, resolveReport } from "../../controllers/mates-mobility/report.controller.js";

const router = Router();

// ===== FEATURE: MM safety report and notification routes - START =====
router.get("/reports", asyncHandler(getReports));
router.post("/reports", asyncHandler(createReport));
router.patch("/reports/:id/resolve", asyncHandler(resolveReport));

router.get("/notifications", asyncHandler(getNotifications));
router.patch("/notifications/read-all", asyncHandler(markAllNotificationsRead));
router.patch("/notifications/:id/read", asyncHandler(markNotificationRead));
// ===== FEATURE: MM safety report and notification routes - END =====

export default router;
