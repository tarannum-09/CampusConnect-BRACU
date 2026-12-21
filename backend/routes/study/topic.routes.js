// This file sends Study topic, library, bookmark, application, claim, and rating URLs to controllers.
import { Router } from "express";
import { asyncHandler } from "../../middleware/index.js";
import { requireLogin } from "../../middleware/auth.middleware.js";
import * as answer from "../../controllers/study/answer.controller.js";
import * as application from "../../controllers/study/application.controller.js";
import * as delivery from "../../controllers/study/delivery.controller.js";
import * as dispute from "../../controllers/study/dispute.controller.js";
import * as payment from "../../controllers/study/payment.controller.js";
import * as quote from "../../controllers/study/quote.controller.js";
import * as rating from "../../controllers/study/rating.controller.js";
import * as library from "../../controllers/study/topic-library.controller.js";
import * as topic from "../../controllers/study/topic.controller.js";
import { createRateLimiter } from "../../utils/study/rate-limit.js";
import { validateId } from "../../utils/study/validate-id.js";

const router = Router();
router.use(requireLogin);

const topicPostLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 10,
  message: "Too many topics posted. Please wait a few minutes before posting again.",
});
const answerPostLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 20,
  message: "Too many answers posted. Please wait a few minutes before posting again.",
});
const quotePostLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 15,
  message: "Too many quotes submitted. Please wait a few minutes before sending another.",
});

// ===== FEATURE: Study Section topic and library routes - START =====
router.get("/similar", asyncHandler(library.getSimilarTopics));
router.get("/bookmarks", asyncHandler(library.getBookmarks));
router.get("/mine", asyncHandler(library.getMyTopics));
router.get("/resolved", asyncHandler(library.getResolvedLibrary));

router.post("/", topicPostLimiter, asyncHandler(topic.createTopic));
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

router.post("/:id/quotes", validateId("id"), quotePostLimiter, asyncHandler(quote.submitQuote));
router.get("/:id/quotes", validateId("id"), asyncHandler(quote.getQuotes));
router.patch("/:id/quotes/:quoteId/accept", validateId("id", "quoteId"), asyncHandler(quote.acceptQuote));
router.post("/:id/fund", validateId("id"), asyncHandler(payment.fundTopicEscrow));
router.patch("/:id/deliver", validateId("id"), asyncHandler(delivery.markTopicDelivered));
router.patch("/:id/confirm-delivery", validateId("id"), asyncHandler(delivery.confirmTopicDelivery));
router.post("/:id/disputes", validateId("id"), asyncHandler(dispute.raiseDispute));

router.post("/:id/claim", validateId("id"), asyncHandler(answer.claimTopic));
router.post("/:id/answers", validateId("id"), answerPostLimiter, asyncHandler(answer.postAnswer));
router.get("/:id/answers", validateId("id"), asyncHandler(answer.getAnswers));

router.post("/:id/ratings", validateId("id"), asyncHandler(rating.rateExchange));
router.get("/:id/ratings", validateId("id"), asyncHandler(rating.getTopicRatings));
// ===== FEATURE: Study Section helper application, claim, answer, and rating routes - END =====

export default router;
