// This file combines every Study Section backend route for server.js to mount at /api/study.
// ===== FEATURE: Assemble Study Section routes - START =====
import { Router } from "express";
import adminRoutes from "./routes/admin.routes.js";
import answerRoutes from "./routes/answer.routes.js";
import availabilityRoutes from "./routes/availability.routes.js";
import bookingRoutes from "./routes/booking.routes.js";
import consultationRoutes from "./routes/consultation.routes.js";
import disputeRoutes from "./routes/dispute.routes.js";
import notificationRoutes from "./routes/notification.routes.js";
import paymentRoutes from "./routes/payment.routes.js";
import resourceRoutes from "./routes/resource.routes.js";
import topicRoutes from "./routes/topic.routes.js";
import userRoutes from "./routes/user.routes.js";
import walletRoutes from "./routes/wallet.routes.js";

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
