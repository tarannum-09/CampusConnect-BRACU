// Module 2, feature 3: after a Completed order the buyer gives 1-5 stars and a short review.
// Each business keeps an average rating computed from all of its reviews.
import { BzBusiness } from "../../models/business/business.model.js";
import { BzOrder } from "../../models/business/order.model.js";
import { BzReview } from "../../models/business/review.model.js";
import { LIMITS } from "../../config/business/constants.js";
import { cleanText, getUserId, isValidId } from "./helpers.js";

// Recalculate a business's average rating and review count from all its reviews.
async function refreshAverageRating(businessId) {
  const reviews = await BzReview.find({ business: businessId }).select("rating");
  let total = 0;
  for (const review of reviews) total += review.rating;
  const averageRating = reviews.length ? Math.round((total / reviews.length) * 10) / 10 : 0;
  await BzBusiness.updateOne({ _id: businessId }, { $set: { averageRating, ratingCount: reviews.length } });
  return { averageRating, ratingCount: reviews.length };
}

// ===== FEATURE: Ratings and reviews - START =====
// Submit one review for one of my Completed orders.
export async function createReview(req, res) {
  const me = getUserId(req);
  const { orderId } = req.body;
  const rating = Number(req.body.rating);
  const comment = cleanText(req.body.comment);

  if (!isValidId(orderId)) return res.status(400).json({ message: "Choose a completed order" });
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ message: "Rating must be a whole number from 1 to 5" });
  }
  if (comment.length > LIMITS.maxReviewLength) {
    return res.status(400).json({ message: `Review must be under ${LIMITS.maxReviewLength} characters` });
  }

  const order = await BzOrder.findOne({ _id: orderId, buyer: me });
  if (!order) return res.status(404).json({ message: "Order not found" });
  if (order.status !== "completed") {
    return res.status(400).json({ message: "You can review only after the order is Completed" });
  }
  const already = await BzReview.findOne({ order: order._id });
  if (already) return res.status(409).json({ message: "You already reviewed this order" });

  const review = await BzReview.create({ business: order.business, order: order._id, buyer: me, rating, comment });
  const summary = await refreshAverageRating(order.business);
  res.status(201).json({ message: "Thank you for your review", review, ...summary });
}

// List all reviews of one business, newest first.
export async function getBusinessReviews(req, res) {
  if (!isValidId(req.params.businessId)) return res.status(400).json({ message: "Invalid business ID" });
  const reviews = await BzReview.find({ business: req.params.businessId })
    .populate("buyer", "name")
    .sort({ createdAt: -1 });
  res.json({ reviews });
}
// ===== FEATURE: Ratings and reviews - END =====
