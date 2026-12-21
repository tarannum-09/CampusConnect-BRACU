// This file sends Study answer edit, delete, upvote, and best-answer URLs to answer.controller.
import { Router } from "express";
import { asyncHandler } from "../../middleware/index.js";
import { requireLogin } from "../../middleware/auth.middleware.js";
import * as actions from "../../controllers/study/answer-actions.controller.js";
import * as answer from "../../controllers/study/answer.controller.js";
import { validateId } from "../../utils/study/validate-id.js";

const router = Router();
router.use(requireLogin);

// ===== FEATURE: Study Section answer routes - START =====
router.put("/:id", validateId("id"), asyncHandler(answer.updateAnswer));
router.delete("/:id", validateId("id"), asyncHandler(answer.deleteAnswer));
router.post("/:id/upvote", validateId("id"), asyncHandler(actions.toggleUpvote));
router.patch("/:id/best", validateId("id"), asyncHandler(actions.markBestAnswer));
// ===== FEATURE: Study Section answer routes - END =====

export default router;
