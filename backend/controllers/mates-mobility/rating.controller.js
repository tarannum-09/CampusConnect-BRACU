// This controller manages participant ratings after meetup completion and updates profile averages.
import { MmPost } from "../../models/mates-mobility/post.model.js";
import { MmProfile } from "../../models/mates-mobility/profile.model.js";
import { MmRating } from "../../models/mates-mobility/rating.model.js";
import { cleanText, isValidId } from "./helpers.js";

// ===== FEATURE: MM participant ratings - START =====
// This function builds the list of participant user IDs for a post.
function getParticipants(post) {
  return [
    { userId: post.posterId, name: post.posterName },
    ...post.acceptedUsers.map((m) => ({ userId: m.userId, name: m.name })),
  ];
}

// This function lists all ratings already submitted for one completed post.
export async function getPostRatings(req, res) {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: "Post not found" });
  const ratings = await MmRating.find({ postId: req.params.id }).sort({ createdAt: -1 });
  res.json(ratings);
}

// This function lets a completed meetup participant rate another participant (1-5 stars).
export async function rateParticipant(req, res) {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: "Post not found" });
  const post = await MmPost.findById(req.params.id);
  if (!post) return res.status(404).json({ message: "Post not found" });
  if (post.status !== "Completed") {
    return res.status(400).json({ message: "You can rate participants after the meetup is Completed" });
  }

  const participants = getParticipants(post);
  const raterInGroup = participants.some((p) => p.userId === req.user.id);
  if (!raterInGroup) return res.status(403).json({ message: "Only meetup participants can rate each other" });

  const rateeId = cleanText(req.body?.rateeId);
  const ratee = participants.find((p) => p.userId === rateeId);
  if (!ratee || rateeId === req.user.id) {
    return res.status(400).json({ message: "Select another participant from this meetup to rate" });
  }

  const stars = Number(req.body?.stars);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return res.status(400).json({ message: "Rating stars must be a whole number from 1 to 5" });
  }

  const existing = await MmRating.findOne({ postId: post._id, raterId: req.user.id, rateeId });
  if (existing) return res.status(409).json({ message: "You already rated this participant for this meetup" });

  const rating = await MmRating.create({
    postId: post._id,
    raterId: req.user.id,
    raterName: req.user.name || "Student",
    rateeId,
    rateeName: ratee.name,
    stars,
    comment: cleanText(req.body?.comment),
  });

  const allRatings = await MmRating.find({ rateeId });
  const total = allRatings.reduce((sum, r) => sum + r.stars, 0);
  const avgRating = Math.round((total / allRatings.length) * 10) / 10;

  await MmProfile.findOneAndUpdate(
    { userId: rateeId },
    { $set: { avgRating, ratingCount: allRatings.length, name: ratee.name } },
    { upsert: true }
  );

  res.status(201).json({ message: "Rating submitted", rating, avgRating, ratingCount: allRatings.length });
}
// ===== FEATURE: MM participant ratings - END =====
