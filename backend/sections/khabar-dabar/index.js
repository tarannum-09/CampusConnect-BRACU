// This file combines every Khabar Dabar backend route for the shared server to mount.
// ===== FEATURE: Assemble KD section routes - START =====
import { Router } from "express";
import foodRoutes from "./routes/food.routes.js";
import orderRoutes from "./routes/order.routes.js";

const router = Router();

router.use(foodRoutes);
router.use(orderRoutes);

export default router;
// ===== FEATURE: Assemble KD section routes - END =====
