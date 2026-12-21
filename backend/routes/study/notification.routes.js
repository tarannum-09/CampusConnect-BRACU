// This file sends Study Section notification URLs to notification.controller.
import { Router } from "express";
import { asyncHandler } from "../../middleware/index.js";
import { requireLogin } from "../../middleware/auth.middleware.js";
import * as notif from "../../controllers/study/notification.controller.js";
import { validateId } from "../../utils/study/validate-id.js";

const router = Router();
router.use(requireLogin);

// ===== FEATURE: Study Section notification routes (FN 4.3) - START =====
router.get("/", asyncHandler(notif.listNotifications));
router.patch("/read-all", asyncHandler(notif.markAllNotificationsRead));
router.get("/preferences", asyncHandler(notif.getPreferences));
router.put("/preferences", asyncHandler(notif.updatePreferences));
router.get("/logs", asyncHandler(notif.listNotificationLogs));
router.patch("/:id/read", validateId("id"), asyncHandler(notif.markNotificationRead));
// ===== FEATURE: Study Section notification routes (FN 4.3) - END =====

export default router;
