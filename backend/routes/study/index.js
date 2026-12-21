// This file combines every Study Section backend route for server.js to mount at /api/study.
// ===== FEATURE: Assemble Study Section routes - START =====
import { Router } from "express";
import adminRoutes from "./admin.routes.js";
import answerRoutes from "./answer.routes.js";
import availabilityRoutes from "./availability.routes.js";
import bookingRoutes from "./booking.routes.js";
import consultationRoutes from "./consultation.routes.js";
import disputeRoutes from "./dispute.routes.js";
import notificationRoutes from "./notification.routes.js";
import paymentRoutes from "./payment.routes.js";
import resourceRoutes from "./resource.routes.js";
import topicRoutes from "./topic.routes.js";
import userRoutes from "./user.routes.js";
import walletRoutes from "./wallet.routes.js";

const router = Router();

router.use("/topics", topicRoutes);
router.use("/answers", answerRoutes);
router.use("/users", userRoutes);
router.use("/resources", resourceRoutes);
router.use("/payments", paymentRoutes);
router.use("/wallet", walletRoutes);
router.use("/disputes", disputeRoutes);
router.use("/consultations", consultationRoutes);
router.use("/availability", availabilityRoutes);
router.use("/bookings", bookingRoutes);
router.use("/notifications", notificationRoutes);
router.use("/admin", adminRoutes);

export default router;
// ===== FEATURE: Assemble Study Section routes - END =====
