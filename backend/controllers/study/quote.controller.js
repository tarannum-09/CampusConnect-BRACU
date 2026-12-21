// This controller handles helper quotes and single-winner quote acceptance for Paid Study topics.
import { StQuote } from "../../models/study/quote.model.js";
import { StTopic } from "../../models/study/topic.model.js";
import { getOrCreateProfile, getProfileMap } from "../../utils/study/profile.js";
import { safeNotify } from "../../utils/study/notify.js";
import { computeTrust } from "../../utils/study/trust.js";

// Validates quote price and message input and returns { error } or { data }.
export function validateQuoteInput(body = {}) {
  const price = Number(body.price);
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (!Number.isFinite(price) || price <= 0) return { error: "Quote price must be greater than 0" };
  if (!message) return { error: "A quote message is required" };
  if (message.length > 500) return { error: "Quote message must be 500 characters or fewer" };
  return { data: { price: Math.round(price * 100) / 100, message } };
}

// Builds the atomic filter ensuring only one quote can ever be accepted per Paid topic.
export function buildAcceptQuoteFilter(topicId) {
  return { _id: topicId, requestType: "Paid", status: "Open", acceptedQuote: null, selectedHelpers: { $size: 0 } };
}

// Formats a quote record with the helper's trust score, label, and Study profile stats.
function formatQuoteItem(item, profile) {
  const trust = computeTrust(profile);
  const stats = profile?.stats || {};
  return {
    quoteId: item._id,
    price: item.price,
    message: item.message,
    status: item.status,
    createdAt: item.createdAt,
    helper: {
      _id: item.helper._id,
      name: item.helper.name,
      tag: item.helper.tag || "student",
      department: profile?.department || "CSE",
      trustScore: trust.score,
      trustLabel: trust.label,
      stats: {
        acceptedAnswers: stats.acceptedAnswers || 0,
        completedRequests: stats.completedRequests || 0,
        avgRating: trust.avgRating,
        ratingCount: stats.ratingCount || 0,
      },
    },
  };
}

// ===== FEATURE: Study Section quotes and acceptance - START =====
// POST /api/study/topics/:id/quotes - submits a helper price quote on an Open Paid topic.
export async function submitQuote(req, res) {
  const topic = await StTopic.findById(req.params.id);
  if (!topic) return res.status(404).json({ message: "Topic not found" });
  if (topic.requestType !== "Paid") return res.status(400).json({ message: "Quotes are only for Paid topics" });
  if (topic.status !== "Open" || topic.acceptedQuote) return res.status(409).json({ message: "This topic is no longer accepting quotes" });
  if (String(topic.author) === String(req.user.id)) return res.status(400).json({ message: "You cannot quote on your own topic" });

  const profile = await getOrCreateProfile(req.user.id);
  const trust = computeTrust(profile);
  if (trust.score < topic.minTrust) {
    return res.status(403).json({ message: `This request needs a trust score of at least ${topic.minTrust}; yours is ${trust.score}` });
  }

  const { error, data } = validateQuoteInput(req.body);
  if (error) return res.status(400).json({ message: error });
  if (await StQuote.findOne({ topic: topic._id, helper: req.user.id })) {
    return res.status(409).json({ message: "You have already submitted a quote for this topic" });
  }

  const quote = await StQuote.create({ topic: topic._id, helper: req.user.id, price: data.price, message: data.message });
  await safeNotify({ userId: topic.author, type: "quote", title: "New quote received", message: `${req.user.name} quoted ৳${data.price} on "${topic.title}".`, link: `#/topics/${topic._id}` });
  res.status(201).json({ message: "Quote sent to the poster", quote });
}

// GET /api/study/topics/:id/quotes - lists helper quotes sorted by trust score for the topic poster.
export async function getQuotes(req, res) {
  const topic = await StTopic.findById(req.params.id);
  if (!topic) return res.status(404).json({ message: "Topic not found" });
  const isOwner = String(topic.author) === String(req.user.id);
  const isModerator = ["admin", "campus_admin", "moderator"].includes(req.user.role);
  if (!isOwner && !isModerator) return res.status(403).json({ message: "Only the poster can view quotes" });

  const rows = await StQuote.find({ topic: topic._id }).populate("helper", "name tag").sort({ createdAt: 1 });
  const profileMap = await getProfileMap(rows.map((item) => item.helper));
  const quotes = rows
    .map((item) => formatQuoteItem(item, profileMap.get(String(item.helper?._id))))
    .sort((a, b) => b.helper.trustScore - a.helper.trustScore || a.price - b.price);

  res.json({ topic: { _id: topic._id, title: topic.title, status: topic.status, budget: topic.budget, agreedPrice: topic.agreedPrice }, total: quotes.length, quotes });
}

// PATCH /api/study/topics/:id/quotes/:quoteId/accept - atomically accepts one quote and assigns the topic.
export async function acceptQuote(req, res) {
  const topic = await StTopic.findById(req.params.id);
  if (!topic) return res.status(404).json({ message: "Topic not found" });
  if (String(topic.author) !== String(req.user.id)) return res.status(403).json({ message: "Only the poster can accept a quote" });
  if (topic.requestType !== "Paid") return res.status(400).json({ message: "Only Paid topics accept quotes" });
  if (topic.status !== "Open") return res.status(409).json({ message: `Topic is already ${topic.status}` });

  const quote = await StQuote.findOne({ _id: req.params.quoteId, topic: topic._id, status: "Pending" }).populate("helper", "name tag");
  if (!quote) return res.status(404).json({ message: "Pending quote not found for this topic" });

  const assigned = await StTopic.findOneAndUpdate(
    buildAcceptQuoteFilter(topic._id),
    {
      $set: {
        status: "Assigned",
        acceptedQuote: quote._id,
        agreedPrice: quote.price,
        selectedHelpers: [quote.helper._id],
        claimedBy: quote.helper._id,
        claimedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );
  if (!assigned) return res.status(409).json({ message: "A quote has already been accepted for this topic" });

  await StQuote.updateOne({ _id: quote._id }, { $set: { status: "Accepted" } });
  await StQuote.updateMany({ topic: topic._id, _id: { $ne: quote._id } }, { $set: { status: "Closed" } });
  await safeNotify({ userId: quote.helper._id, type: "quote", title: "Quote accepted", message: `Your ৳${quote.price} quote for "${topic.title}" was accepted.`, link: `#/topics/${topic._id}` });

  const trust = computeTrust(await getOrCreateProfile(quote.helper._id));
  res.json({
    message: `Accepted ${quote.helper.name}'s quote (৳${quote.price}). Topic is now Assigned.`,
    topic: { _id: assigned._id, status: assigned.status, acceptedQuote: assigned.acceptedQuote, agreedPrice: assigned.agreedPrice },
    quote: { quoteId: quote._id, status: "Accepted", price: quote.price, helper: { _id: quote.helper._id, name: quote.helper.name, trustScore: trust.score, trustLabel: trust.label } },
  });
}
// ===== FEATURE: Study Section quotes and acceptance - END =====
