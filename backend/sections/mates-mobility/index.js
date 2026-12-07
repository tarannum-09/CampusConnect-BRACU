// This file combines every Mates & Mobility backend route under login protection.
// ===== FEATURE: Assemble MM section routes - START =====
import { Router } from "express";
import { requireLogin } from "../../middleware/auth.middleware.js";
import matchRoutes from "./routes/match.routes.js";
import postRoutes from "./routes/post.routes.js";
import safetyRoutes from "./routes/safety.routes.js";

const router = Router();

router.use(requireLogin);
router.use(postRoutes);
router.use(matchRoutes);
router.use(safetyRoutes);

export default router;
// ===== FEATURE: Assemble MM section routes - END =====
