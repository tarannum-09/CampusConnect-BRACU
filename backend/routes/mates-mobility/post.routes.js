// This router maps Mates & Mobility profile, area, and post endpoints to controllers.
import { Router } from "express";
import { asyncHandler } from "../../middleware/index.js";
import { completePost, confirmParticipation } from "../../controllers/mates-mobility/join.controller.js";
import { closePost, createPost, deletePost, getPostById, getPosts, updatePost } from "../../controllers/mates-mobility/post.controller.js";
import { getAreas, getMyProfile, getPublicProfile, saveMyProfile } from "../../controllers/mates-mobility/profile.controller.js";

const router = Router();

// ===== FEATURE: MM profile and post routes - START =====
router.get("/areas", asyncHandler(getAreas));
router.get("/profile", asyncHandler(getMyProfile));
router.put("/profile", asyncHandler(saveMyProfile));
router.get("/profiles/:userId", asyncHandler(getPublicProfile));

router.get("/posts", asyncHandler(getPosts));
router.post("/posts", asyncHandler(createPost));
router.get("/posts/:id", asyncHandler(getPostById));
router.put("/posts/:id", asyncHandler(updatePost));
router.patch("/posts/:id/close", asyncHandler(closePost));
router.delete("/posts/:id", asyncHandler(deletePost));
router.patch("/posts/:id/complete", asyncHandler(completePost));
router.patch("/posts/:id/confirm-participation", asyncHandler(confirmParticipation));
// ===== FEATURE: MM profile and post routes - END =====

export default router;
