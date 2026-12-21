// This controller handles mutual post-resolution ratings (one per party per request).
import { User } from "../../models/user.model.js";
import { RATING_TAGS, REVEAL_RATINGS_AFTER_MS } from "../../config/study/constants.js";
import { StAnswer } from "../../models/study/answer.model.js";
import { StProfile } from "../../models/study/profile.model.js";
import { StRating } from "../../models/study/rating.model.js";
import { StTopic } from "../../models/study/topic.model.js";
import { getOrCreateProfile, getProfileMap, publicUser } from "../../utils/study/profile.js";
import { computeTrust } from "../../utils/study/trust.js";

// Resolves the helper user ID allowed to participate in mutual rating for Resolved or Completed topics.
export function resolveRatingHelperId(topic, bestAnswer) {
  if (!topic) return "";
  if (topic.status === "Resolved" && bestAnswer?.author) return String(bestAnswer.author?._id || bestAnswer.author);
  if (topic.status === "Completed" && topic.selectedHelpers?.length > 0) {
    return String(topic.selectedHelpers[0]?._id || topic.selectedHelpers[0]);
  }
  return "";
}

// ===== FEATURE: Study Section mutual ratings - START =====
// POST /api/study/topics/:id/ratings - submits one rating between seeker and accepted helper.
export async function rateExchange(req, res) {
  const topic = await StTopic.findById(req.params.id);
  if (!topic) return res.status(404).json({ message: "Topic not found" });
  if (!["Resolved", "Completed"].includes(topic.status)) {
    return res.status(400).json({ message: "You can rate only after the topic is resolved or completed" });
  }
  const best = topic.bestAnswer ? await StAnswer.findById(topic.bestAnswer) : null;
  const seekerId = String(topic.author);
  const helperId = resolveRatingHelperId(topic, best);
  if (!helperId) return res.status(400).json({ message: "No accepted helper found to rate for this topic" });

  const me = String(req.user.id);
  if (me !== seekerId && me !== helperId) return res.status(403).json({ message: "Only the poster and chosen helper can rate this exchange" });

  const { rating, tags = [], comment = "" } = req.body || {};
  const stars = Number(rating);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) return res.status(400).json({ message: "Rating must be a whole number from 1 to 5" });
  const tagList = Array.isArray(tags) ? tags : [];
  const badTags = tagList.filter((t) => !RATING_TAGS.includes(t));
  if (badTags.length) return res.status(400).json({ message: `Unknown tags: ${badTags.join(", ")}` });

  if (await StRating.findOne({ topic: topic._id, rater: req.user.id })) return res.status(409).json({ message: "You have already rated this request" });

  const rateeId = me === seekerId ? helperId : seekerId;
  const saved = await StRating.create({ topic: topic._id, rater: req.user.id, ratee: rateeId, rating: stars, tags: tagList, comment: String(comment || "").trim() });
  await getOrCreateProfile(rateeId);
  const [rateeUser, rateeProfile] = await Promise.all([
    User.findById(rateeId).select("name"),
    StProfile.findOneAndUpdate({ user: rateeId }, { $inc: { "stats.ratingTotal": stars, "stats.ratingCount": 1 } }, { returnDocument: "after" }),
  ]);
  const trust = computeTrust(rateeProfile);
  res.status(201).json({ message: `Rating submitted for ${rateeUser?.name || "user"}`, rating: saved, rateeTrust: { score: trust.score, label: trust.label } });
}

// GET /api/study/topics/:id/ratings - reveals ratings once both sides submit or after 7 days.
export async function getTopicRatings(req, res) {
  const topic = await StTopic.findById(req.params.id);
  if (!topic) return res.status(404).json({ message: "Topic not found" });

  const [ratings, best] = await Promise.all([
    StRating.find({ topic: topic._id }).populate("rater", "name tag").populate("ratee", "name tag"),
    topic.bestAnswer ? StAnswer.findById(topic.bestAnswer).select("author") : Promise.resolve(null),
  ]);
  const me = String(req.user.id);
  const helperId = resolveRatingHelperId(topic, best);
  const isParticipant = me === String(topic.author) || (helperId && me === helperId);
  const hasRated = ratings.some((r) => String(r.rater?._id || r.rater) === me);
  const canRate = Boolean(["Resolved", "Completed"].includes(topic.status) && isParticipant && !hasRated);

  const doneAt = topic.completedAt || topic.resolvedAt;
  const expired = doneAt && Date.now() - new Date(doneAt).getTime() > REVEAL_RATINGS_AFTER_MS;
  if (ratings.length < 2 && !expired) {
    return res.json({
      topicId: topic._id,
      visible: false,
      submitted: ratings.length,
      canRate,
      hasRated,
      message: "Ratings appear once both sides submit, or 7 days after completion",
    });
  }

  const profileMap = await getProfileMap(ratings.flatMap((r) => [r.rater, r.ratee]));
  res.json({
    topicId: topic._id,
    visible: true,
    total: ratings.length,
    canRate,
    hasRated,
    ratings: ratings.map((r) => ({
      _id: r._id,
      rater: publicUser(r.rater, profileMap.get(String(r.rater?._id))),
      ratee: publicUser(r.ratee, profileMap.get(String(r.ratee?._id))),
      rating: r.rating,
      tags: r.tags,
      comment: r.comment,
      createdAt: r.createdAt,
    })),
  });
}
// ===== FEATURE: Study Section mutual ratings - END =====
