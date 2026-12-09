// This file combines every Study Section backend route for server.js to mount at /api/study.
// ===== FEATURE: Assemble Study Section routes - START =====
import { Router } from "express";
import answerRoutes from "./routes/answer.routes.js";
import resourceRoutes from "./routes/resource.routes.js";
import topicRoutes from "./routes/topic.routes.js";
import userRoutes from "./routes/user.routes.js";

const router = Router();

router.use("/topics", topicRoutes);
router.use("/answers", answerRoutes);
router.use("/users", userRoutes);
router.use("/resources", resourceRoutes);

export default router;
// ===== FEATURE: Assemble Study Section routes - END =====
