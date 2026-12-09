// This file sends Study topic, library, bookmark, application, claim, and rating URLs to controllers.
import { Router } from "express";
import { asyncHandler } from "../../../middleware/index.js";
import { requireLogin } from "../../../middleware/auth.middleware.js";
import * as answer from "../controllers/answer.controller.js";
import * as application from "../controllers/application.controller.js";
import * as rating from "../controllers/rating.controller.js";
import * as library from "../controllers/topic-library.controller.js";
import * as topic from "../controllers/topic.controller.js";
import { validateId } from "../utils/validate-id.js";

const router = Router();
router.use(requireLogin);

// ===== FEATURE: Study Section topic and library routes - START =====
router.get("/similar", asyncHandler(library.getSimilarTopics));
router.get("/bookmarks", asyncHandler(library.getBookmarks));
router.get("/mine", asyncHandler(library.getMyTopics));
router.get("/resolved", asyncHandler(library.getResolvedLibrary));

router.post("/", asyncHandler(topic.createTopic));
router.get("/", asyncHandler(topic.getTopics));
router.get("/:id", validateId("id"), asyncHandler(topic.getTopicById));
router.put("/:id", validateId("id"), asyncHandler(topic.updateTopic));
router.delete("/:id", validateId("id"), asyncHandler(topic.deleteTopic));
router.post("/:id/bookmark", validateId("id"), asyncHandler(library.toggleBookmark));
// ===== FEATURE: Study Section topic and library routes - END =====

// ===== FEATURE: Study Section helper application, claim, answer, and rating routes - START =====
router.post("/:id/apply", validateId("id"), asyncHandler(application.applyToHelp));
router.get("/:id/applicants", validateId("id"), asyncHandler(application.getApplicants));
router.patch("/:id/applicants/:appId/select", validateId("id", "appId"), asyncHandler(application.selectApplicant));

router.post("/:id/claim", validateId("id"), asyncHandler(answer.claimTopic));
router.post("/:id/answers", validateId("id"), asyncHandler(answer.postAnswer));
router.get("/:id/answers", validateId("id"), asyncHandler(answer.getAnswers));

router.post("/:id/ratings", validateId("id"), asyncHandler(rating.rateExchange));
router.get("/:id/ratings", validateId("id"), asyncHandler(rating.getTopicRatings));
// ===== FEATURE: Study Section helper application, claim, answer, and rating routes - END =====

export default router;
