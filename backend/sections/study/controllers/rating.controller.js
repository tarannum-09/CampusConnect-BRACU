// This controller handles mutual post-resolution ratings (one per party per request).
import { User } from "../../../models/user.model.js";
import { RATING_TAGS, REVEAL_RATINGS_AFTER_MS } from "../config/constants.js";
import { StAnswer } from "../models/answer.model.js";
import { StProfile } from "../models/profile.model.js";
import { StRating } from "../models/rating.model.js";
import { StTopic } from "../models/topic.model.js";
import { getOrCreateProfile, getProfileMap, publicUser } from "../utils/profile.js";
import { computeTrust } from "../utils/trust.js";

// ===== FEATURE: Study Section mutual ratings - START =====
// POST /api/study/topics/:id/ratings - submits one rating between seeker and accepted helper.
export async function rateExchange(req, res) {
  const topic = await StTopic.findById(req.params.id);
  if (!topic) return res.status(404).json({ message: "Topic not found" });
  if (topic.status !== "Resolved" || !topic.bestAnswer) return res.status(400).json({ message: "You can rate only after the topic is resolved" });

  const best = await StAnswer.findById(topic.bestAnswer);
  if (!best) return res.status(404).json({ message: "Best answer not found" });

  const seekerId = String(topic.author);
  const helperId = String(best.author);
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

  const ratings = await StRating.find({ topic: topic._id }).populate("rater", "name tag").populate("ratee", "name tag");
  const expired = topic.resolvedAt && Date.now() - topic.resolvedAt.getTime() > REVEAL_RATINGS_AFTER_MS;
  if (ratings.length < 2 && !expired) {
    return res.json({ topicId: topic._id, visible: false, submitted: ratings.length, message: "Ratings appear once both sides submit, or 7 days after resolution" });
  }

  const profileMap = await getProfileMap(ratings.flatMap((r) => [r.rater, r.ratee]));
  res.json({
    topicId: topic._id,
    visible: true,
    total: ratings.length,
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
