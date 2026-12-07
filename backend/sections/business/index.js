import { Router } from "express";
import businessRoutes from "./routes/business.routes.js";

const router = Router();

router.use("/", businessRoutes);

export default router;