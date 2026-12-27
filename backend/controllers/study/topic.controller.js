// This controller handles creating, browsing, reading, updating, and deleting Study topics.
import { ALL_STATUSES, CATEGORIES, REQUEST_TYPES, URGENCIES } from "../../config/study/constants.js";
import { StAnswer } from "../../models/study/answer.model.js";
import { StApplication } from "../../models/study/application.model.js";
import { StAvailability } from "../../models/study/availability.model.js";
import { StDispute } from "../../models/study/dispute.model.js";
import { StEscrow } from "../../models/study/escrow.model.js";
import { StProfile } from "../../models/study/profile.model.js";
import { StQuote } from "../../models/study/quote.model.js";
import { StRating } from "../../models/study/rating.model.js";
import { StTopic } from "../../models/study/topic.model.js";
import { getOrCreateProfile, getProfileMap } from "../../utils/study/profile.js";
import { serializeTopic } from "../../utils/study/serialize.js";
import { canViewPrivateTopicMeta, toList, validateTopicUpdate } from "../../utils/study/topic-validate.js";

export { canViewPrivateTopicMeta, toList, validateTopicUpdate };

const AUTHOR_FIELDS = "name tag";

// Validates createTopic fields and returns { error } or { data }.
export function parseNewTopic(body = {}) {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const course = typeof body.course === "string" ? body.course.trim().toUpperCase() : "";
  const category = body.category || "Concept";
  const urgency = body.urgency || "No rush";
  const requestType = body.requestType === "Paid" ? "Paid" : "Unpaid";
  const budget = Number(body.budget || 0);
  const minTrust = Number(body.minTrust || 0);

  if (!title || !description || !course) return { error: "Title, description and course are required" };
  if (title.length > 120) return { error: "Title must be 120 characters or fewer" };
  if (!CATEGORIES.includes(category)) return { error: `Category must be one of: ${CATEGORIES.join(", ")}` };
  if (!URGENCIES.includes(urgency)) return { error: `Urgency must be one of: ${URGENCIES.join(", ")}` };
  if (body.requestType && !REQUEST_TYPES.includes(body.requestType)) return { error: "Invalid request type" };
  if (requestType === "Paid" && (!Number.isFinite(budget) || budget <= 0)) return { error: "A paid request needs a budget greater than 0" };
  if (!Number.isFinite(minTrust) || minTrust < 0 || minTrust > 100) return { error: "Minimum trust must be between 0 and 100" };

  return {
    data: {
      title, description, course, category, urgency, requestType,
      tags: Array.isArray(body.tags) ? body.tags : toList(body.tags),
      attachments: Array.isArray(body.attachments) ? body.attachments : [],
      anonymous: Boolean(body.anonymous),
      budget: requestType === "Paid" ? budget : 0,
      minTrust: requestType === "Paid" ? minTrust : 0,
    },
  };
}

// ===== FEATURE: Study topic CRUD and browsing - START =====
// POST /api/study/topics - creates an unpaid or paid Study topic.
export async function createTopic(req, res) {
  const { error, data } = parseNewTopic(req.body);
  if (error) return res.status(400).json({ message: error });

  const viewerProfile = await getOrCreateProfile(req.user.id);
  const topic = await StTopic.create({ ...data, author: req.user.id });
  await topic.populate("author", AUTHOR_FIELDS);
  const profileMap = new Map([[String(req.user.id), viewerProfile]]);
  res.status(201).json({ message: "Topic posted", topic: serializeTopic(topic, req.user, profileMap, viewerProfile) });
}

// GET /api/study/topics - browses, searches, filters, and paginates Study topics.
export async function getTopics(req, res) {
  const { q, course, category, tag, type, status, consultation, sort = "newest" } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const filter = {};
  if (q) filter.$text = { $search: String(q) };
  if (course) filter.course = { $in: toList(course).map((c) => c.toUpperCase()) };
  if (category) filter.category = { $in: toList(category) };
  if (tag) filter.tags = { $in: toList(tag).map((t) => t.toLowerCase()) };
  if (type && REQUEST_TYPES.includes(type)) filter.requestType = type;
  if (status) {
    const allowed = toList(status).filter((s) => ALL_STATUSES.includes(s));
    if (allowed.length) filter.status = { $in: allowed };
  }

  const availableIds = await StAvailability.distinct("helper", { active: true });
  const availableSet = new Set(availableIds.map(String));
  if (consultation === "available" || consultation === "true") {
    filter.$or = [{ claimedBy: { $in: availableIds } }, { selectedHelpers: { $in: availableIds } }, { author: { $in: availableIds }, anonymous: false }];
  }
  const sorts = { newest: { createdAt: -1 }, oldest: { createdAt: 1 }, most_answers: { answersCount: -1, createdAt: -1 }, relevance: q ? { score: { $meta: "textScore" } } : { createdAt: -1 } };
  const [total, topics, viewerProfile] = await Promise.all([
    StTopic.countDocuments(filter),
    StTopic.find(filter, q ? { score: { $meta: "textScore" } } : {}).sort(sorts[sort] || sorts.newest).skip((page - 1) * limit).limit(limit).populate("author", AUTHOR_FIELDS).populate("claimedBy", AUTHOR_FIELDS),
    getOrCreateProfile(req.user.id),
  ]);
  const profileMap = await getProfileMap(topics.flatMap((t) => [t.author, t.claimedBy]));
  const items = topics.map((t) => ({
    ...serializeTopic(t, req.user, profileMap, viewerProfile),
    hasConsultationMeeting: [!t.anonymous && t.author?._id, t.claimedBy?._id, ...(t.selectedHelpers || [])].some((id) => id && availableSet.has(String(id))),
  }));
  res.json({ total, page, pages: Math.ceil(total / limit), topics: items });
}

// GET /api/study/topics/:id - returns one topic with author, helper, quote, and scoped escrow/dispute details.
export async function getTopicById(req, res) {
  const [topic, viewerProfile, viewerQuote] = await Promise.all([
    StTopic.findById(req.params.id).populate("author", AUTHOR_FIELDS).populate("selectedHelpers", AUTHOR_FIELDS).populate("claimedBy", AUTHOR_FIELDS),
    getOrCreateProfile(req.user.id),
    StQuote.findOne({ topic: req.params.id, helper: req.user.id }).select("price message status createdAt"),
  ]);
  if (!topic) return res.status(404).json({ message: "Topic not found" });
  const profileMap = await getProfileMap([topic.author, topic.claimedBy, ...(topic.selectedHelpers || [])]);
  const data = serializeTopic(topic, req.user, profileMap, viewerProfile);
  if (viewerQuote) data.viewerQuote = viewerQuote;
  if (canViewPrivateTopicMeta(topic, req.user)) {
    const [escrow, dispute] = await Promise.all([
      StEscrow.findOne({ topic: req.params.id }).sort({ createdAt: -1 }).select("amount paymentStatus fundedAt releasedAt commissionPercent commissionAmount helperAmount tranId"),
      StDispute.findOne({ topic: req.params.id }).sort({ createdAt: -1 }).select("status resolution seekerPercent helperPercent reason adminNote resolvedAt createdAt"),
    ]);
    if (escrow) data.escrow = escrow;
    if (dispute) data.dispute = dispute;
  }
  res.json({ topic: data });
}

// PUT /api/study/topics/:id - edits an open or in-progress topic owned by the requester.
export async function updateTopic(req, res) {
  const topic = await StTopic.findById(req.params.id);
  if (!topic) return res.status(404).json({ message: "Topic not found" });
  if (String(topic.author) !== String(req.user.id)) return res.status(403).json({ message: "Only the poster can edit this topic" });
  if (!["Open", "In progress"].includes(topic.status)) return res.status(400).json({ message: `A ${topic.status.toLowerCase()} topic cannot be edited` });

  const { error, data } = validateTopicUpdate(topic, req.body || {});
  if (error) return res.status(400).json({ message: error });
  Object.assign(topic, data);

  await topic.save();
  await topic.populate("author", AUTHOR_FIELDS);
  const viewerProfile = await getOrCreateProfile(req.user.id);
  res.json({ message: "Topic updated", topic: serializeTopic(topic, req.user, await getProfileMap([topic.author]), viewerProfile) });
}

// DELETE /api/study/topics/:id - deletes a non-resolved topic and its related Study records.
export async function deleteTopic(req, res) {
  const topic = await StTopic.findById(req.params.id);
  if (!topic) return res.status(404).json({ message: "Topic not found" });
  if (String(topic.author) !== String(req.user.id)) return res.status(403).json({ message: "Only the poster can delete this topic" });
  if (!["Open", "In progress", "Closed"].includes(topic.status)) return res.status(400).json({ message: `A ${topic.status.toLowerCase()} topic cannot be deleted` });

  await Promise.all([
    StAnswer.deleteMany({ topic: topic._id }),
    StApplication.deleteMany({ topic: topic._id }),
    StQuote.deleteMany({ topic: topic._id }),
    StRating.deleteMany({ topic: topic._id }),
    StProfile.updateMany({ bookmarks: topic._id }, { $pull: { bookmarks: topic._id } }),
  ]);
  await topic.deleteOne();
  res.json({ message: "Topic deleted", topicId: topic._id });
}
// ===== FEATURE: Study topic CRUD and browsing - END =====
