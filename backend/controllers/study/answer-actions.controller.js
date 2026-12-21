// This controller handles answer upvotes and marking the accepted best answer.
import { BEST_ANSWER_POINTS } from "../../config/study/constants.js";
import { StAnswer } from "../../models/study/answer.model.js";
import { StProfile } from "../../models/study/profile.model.js";
import { StTopic } from "../../models/study/topic.model.js";
import { getOrCreateProfile } from "../../utils/study/profile.js";
import { safeNotify } from "../../utils/study/notify.js";
import { getAnswerVisibility } from "./answer.controller.js";

// Awards milestone Study badges based on StProfile counts.
async function awardBadges(userId) {
  const profile = await getOrCreateProfile(userId);
  const earned = [];
  if (profile.stats.acceptedAnswers >= 1) earned.push("First accepted");
  if (profile.stats.acceptedAnswers >= 10) earned.push("10 accepted");
  if (profile.reputation >= 100) earned.push("Rising star");
  if (profile.stats.completedRequests >= 50) earned.push("50 helped");
  const fresh = earned.filter((badge) => !profile.badges.includes(badge));
  if (fresh.length) await StProfile.updateOne({ user: userId }, { $addToSet: { badges: { $each: fresh } } });
  return fresh;
}

// ===== FEATURE: Study Section answer upvotes and best answer - START =====
// POST /api/study/answers/:id/upvote - toggles upvote on another user's answer.
export async function toggleUpvote(req, res) {
  const answer = await StAnswer.findById(req.params.id);
  if (!answer) return res.status(404).json({ message: "Answer not found" });
  if (String(answer.author) === String(req.user.id)) return res.status(400).json({ message: "You cannot upvote your own answer" });
  const topic = await StTopic.findById(answer.topic);
  const visibility = getAnswerVisibility(topic, req.user);
  if (!visibility.visible) return res.status(403).json({ message: visibility.reason });

  let updated = await StAnswer.findOneAndUpdate(
    { _id: answer._id, upvotes: { $ne: req.user.id } },
    { $addToSet: { upvotes: req.user.id }, $inc: { upvoteCount: 1 } },
    { returnDocument: "after" }
  );
  let upvoted = true;
  if (!updated) {
    updated = await StAnswer.findOneAndUpdate(
      { _id: answer._id, upvotes: req.user.id },
      { $pull: { upvotes: req.user.id }, $inc: { upvoteCount: -1 } },
      { returnDocument: "after" }
    );
    upvoted = false;
  }
  res.json({ message: upvoted ? "Answer upvoted" : "Upvote removed", answerId: updated._id, upvoted, upvoteCount: updated.upvoteCount });
}

// Returns the reputation points awarded when an answer is marked best (FN 2.3: accepted best answers only; upvoteCount > 0 is not required).
export function bestAnswerPoints() {
  return BEST_ANSWER_POINTS;
}

// Checks whether a topic can be resolved via markBestAnswer (blocks Paid escrow lifecycle states).
export function canMarkBestAnswer(topic) {
  if (!topic) return { ok: false, status: 404, message: "Topic not found" };
  if (topic.requestType === "Paid" && ["Assigned", "Funded", "Delivered", "Disputed", "Completed", "Refunded"].includes(topic.status)) {
    return { ok: false, status: 409, message: "Paid topics in progress must use delivery confirmation or dispute resolution instead of marking a best answer" };
  }
  if (!["Open", "In progress"].includes(topic.status)) {
    return { ok: false, status: 409, message: `A ${topic.status.toLowerCase()} topic cannot mark a best answer` };
  }
  return { ok: true };
}

// PATCH /api/study/answers/:id/best - marks best answer, resolves topic, and awards accepted-answer points/badges.
export async function markBestAnswer(req, res) {
  const answer = await StAnswer.findById(req.params.id);
  if (!answer) return res.status(404).json({ message: "Answer not found" });

  const topic = await StTopic.findById(answer.topic);
  if (!topic) return res.status(404).json({ message: "Topic not found" });
  if (String(topic.author) !== String(req.user.id)) return res.status(403).json({ message: "Only the poster can mark the best answer" });
  const check = canMarkBestAnswer(topic);
  if (!check.ok) return res.status(check.status).json({ message: check.message });

  const resolved = await StTopic.findOneAndUpdate(
    { _id: topic._id, bestAnswer: null, status: { $in: ["Open", "In progress"] } },
    { bestAnswer: answer._id, status: "Resolved", resolvedAt: new Date() },
    { returnDocument: "after" }
  );
  if (!resolved) return res.status(409).json({ message: "A best answer was already chosen for this topic" });

  answer.isBest = true;
  await answer.save();

  const pointsAwarded = bestAnswerPoints();
  await Promise.all([getOrCreateProfile(answer.author), getOrCreateProfile(topic.author)]);
  await StProfile.updateOne({ user: answer.author }, { $inc: { reputation: pointsAwarded, "stats.acceptedAnswers": 1, "stats.completedRequests": 1 } });
  await StProfile.updateOne({ user: topic.author }, { $inc: { "stats.completedRequests": 1 } });
  const newBadges = await awardBadges(answer.author);
  await safeNotify({ userId: answer.author, type: "reply", title: "Best answer selected", message: `Your answer on "${topic.title}" was marked best (+${pointsAwarded} pts).`, link: `#/topics/${topic._id}` });

  res.json({
    message: "Best answer marked. Topic resolved.",
    topic: { _id: resolved._id, status: resolved.status, bestAnswer: resolved.bestAnswer, resolvedAt: resolved.resolvedAt },
    reputation: { helper: answer.author, pointsAwarded, reason: "Accepted best answer", newBadges },
  });
}
// ===== FEATURE: Study Section answer upvotes and best answer - END =====
