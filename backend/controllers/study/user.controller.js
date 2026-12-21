// This controller returns a user's Study Section trust score breakdown and received ratings.
import { User } from "../../models/user.model.js";
import { TRUST_RANGES } from "../../config/study/constants.js";
import { StRating } from "../../models/study/rating.model.js";
import { getOrCreateProfile } from "../../utils/study/profile.js";
import { computeTrust } from "../../utils/study/trust.js";

// ===== FEATURE: Study Section trust profile and ratings - START =====
// GET /api/study/users/:id/trust - returns trust score, breakdown, reputation, and badges.
export async function getTrustScore(req, res) {
  const user = await User.findById(req.params.id).select("name tag");
  if (!user) return res.status(404).json({ message: "User not found" });

  const profile = await getOrCreateProfile(user._id);
  const trust = computeTrust(profile);
  res.json({
    user: { _id: user._id, name: user.name, department: profile.department, tag: user.tag || "student" },
    trustScore: trust.score,
    trustLabel: trust.label,
    ranges: TRUST_RANGES,
    breakdown: trust.breakdown,
    reputation: profile.reputation,
    acceptedAnswers: profile.stats.acceptedAnswers,
    avgRating: trust.avgRating,
    badges: profile.badges,
  });
}

// GET /api/study/users/:id/ratings - lists Study Section ratings received by a user.
export async function getUserRatings(req, res) {
  const user = await User.findById(req.params.id).select("name");
  if (!user) return res.status(404).json({ message: "User not found" });

  const [profile, ratings] = await Promise.all([
    getOrCreateProfile(user._id),
    StRating.find({ ratee: user._id }).sort({ createdAt: -1 }).populate("rater", "name").populate("topic", "title course"),
  ]);
  const trust = computeTrust(profile);
  res.json({
    user: { _id: user._id, name: user.name },
    avgRating: trust.avgRating,
    totalRatings: profile.stats.ratingCount,
    ratings: ratings.map((r) => ({ _id: r._id, from: r.rater?.name, rating: r.rating, tags: r.tags, comment: r.comment, topic: r.topic ? `${r.topic.course} · ${r.topic.title}` : null, createdAt: r.createdAt })),
  });
}
// ===== FEATURE: Study Section trust profile and ratings - END =====
