// This file sends Study curated resource URLs to resource.controller.
import { Router } from "express";
import { asyncHandler } from "../../middleware/index.js";
import { requireLogin } from "../../middleware/auth.middleware.js";
import { addResource, deleteResource, getResources } from "../../controllers/study/resource.controller.js";
import { validateId } from "../../utils/study/validate-id.js";

const router = Router();
router.use(requireLogin);

// ===== FEATURE: Study Section curated resource routes - START =====
router.get("/", asyncHandler(getResources));
router.post("/", asyncHandler(addResource));
router.delete("/:id", validateId("id"), asyncHandler(deleteResource));
// ===== FEATURE: Study Section curated resource routes - END =====

export default router;
