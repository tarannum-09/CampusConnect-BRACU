// This router maps Mates & Mobility join request, private chat, and rating endpoints.
import { Router } from "express";
import { asyncHandler } from "../../middleware/index.js";
import { getMessages, sendMessage } from "../../controllers/mates-mobility/chat.controller.js";
import { getMyJoinRequests, getPostJoinRequests, respondJoinRequest, sendJoinRequest } from "../../controllers/mates-mobility/join.controller.js";
import { getPostRatings, rateParticipant } from "../../controllers/mates-mobility/rating.controller.js";

const router = Router();

// ===== FEATURE: MM join, chat, and rating routes - START =====
router.get("/join-requests/mine", asyncHandler(getMyJoinRequests));
router.get("/posts/:id/join-requests", asyncHandler(getPostJoinRequests));
router.post("/posts/:id/join-requests", asyncHandler(sendJoinRequest));
router.patch("/join-requests/:id/respond", asyncHandler(respondJoinRequest));

router.get("/posts/:id/messages", asyncHandler(getMessages));
router.post("/posts/:id/messages", asyncHandler(sendMessage));

router.get("/posts/:id/ratings", asyncHandler(getPostRatings));
router.post("/posts/:id/ratings", asyncHandler(rateParticipant));
// ===== FEATURE: MM join, chat, and rating routes - END =====

export default router;
