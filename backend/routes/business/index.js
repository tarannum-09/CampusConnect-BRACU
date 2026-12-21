// Business Section (bz) entry: every route needs a logged-in user, then goes to its routes file.
// server.js mounts this router at /api/business.
import { Router } from "express";
import { requireLogin } from "../../middleware/auth.middleware.js";
import businessRoutes from "./business.routes.js";
import productRoutes from "./product.routes.js";
import inquiryRoutes from "./inquiry.routes.js";
import orderRoutes from "./order.routes.js";

const router = Router();

router.use(requireLogin); // no anonymous access in CampusConnect
router.use(businessRoutes); // Module 1: profiles, admin approval; Module 2: business search, reviews
router.use(productRoutes); // Module 1: product listings; Module 2: product search
router.use(inquiryRoutes); // Module 2: inquiries and reply threads
router.use(orderRoutes); // Module 3: orders, status, analytics

export default router;
