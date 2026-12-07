// This controller handles helper claims, posting/editing/deleting/upvoting answers, and marking best answer.
import { BEST_ANSWER_POINTS } from "../config/constants.js";
import { StAnswer } from "../models/answer.model.js";
import { StProfile } from "../models/profile.model.js";
import { StTopic } from "../models/topic.model.js";
import { getOrCreateProfile, getProfileMap, publicUser } from "../utils/profile.js";

const AUTHOR_FIELDS = "name tag";

// Checks whether a user is allowed to post an answer under Paid/Unpaid single-helper rules.
export function canUserAnswerTopic(topic, userId) {
  if (!topic || topic.status === "Closed") return { ok: false, status: 400, message: "This topic is closed" };
  if (String(topic.author) === String(userId)) return { ok: false, status: 403, message: "You cannot answer your own topic" };

  const helpers = topic.selectedHelpers || [];
  const isAccepted = helpers.some((helperId) => String(helperId) === String(userId));
  if (topic.requestType === "Paid") {
    return isAccepted ? { ok: true } : { ok: false, status: 403, message: "Only the accepted helper can answer this paid topic" };
  }
  if (helpers.length > 0 && !isAccepted) {
    return { ok: false, status: 403, message: "A helper has already been accepted for this topic; only they can answer" };
  }
  return { ok: true };
}

// Formats one answer with public author details and viewer upvote state.
function serializeAnswer(answer, viewerId, profileMap) {
  const data = answer.toObject();
  data.author = publicUser(data.author, profileMap.get(String(data.author?._id || data.author)));
  data.hasUpvoted = data.upvotes.some((id) => String(id) === String(viewerId));
  delete data.upvotes;
  return data;
}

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

// ===== FEATURE: Study Section claims, answers, upvotes, and best answer - START =====
// POST /api/study/topics/:id/claim - lets an accepted or eligible unpaid helper mark active help.
export async function claimTopic(req, res) {
  const topic = await StTopic.findById(req.params.id);
  if (!topic) return res.status(404).json({ message: "Topic not found" });
  const check = canUserAnswerTopic(topic, req.user.id);
  if (!check.ok) return res.status(check.status).json({ message: check.message });

  const claimed = await StTopic.findOneAndUpdate(
    { _id: topic._id, claimedBy: null, status: { $in: ["Open", "In progress"] } },
    { claimedBy: req.user.id, claimedAt: new Date(), status: "In progress" },
    { returnDocument: "after" }
  ).populate("claimedBy", AUTHOR_FIELDS);

  if (!claimed) {
    const current = await StTopic.findById(topic._id).populate("claimedBy", "name");
    const by = current?.claimedBy ? ` by ${current.claimedBy.name}` : "";
    return res.status(409).json({ message: `This topic is already claimed${by} or no longer open` });
  }

  const profileMap = await getProfileMap([claimed.claimedBy]);
  res.json({
    message: `${req.user.name} claimed this topic ("I can help")`,
    topic: { _id: claimed._id, title: claimed.title, status: claimed.status, claimedBy: publicUser(claimed.claimedBy, profileMap.get(String(claimed.claimedBy._id))), claimedAt: claimed.claimedAt },
  });
}

// POST /api/study/topics/:id/answers - posts an answer (text, code, files, links).
export async function postAnswer(req, res) {
  const topic = await StTopic.findById(req.params.id);
  if (!topic) return res.status(404).json({ message: "Topic not found" });
  const check = canUserAnswerTopic(topic, req.user.id);
  if (!check.ok) return res.status(check.status).json({ message: check.message });

  const { body, code = "", files = [], links = [] } = req.body || {};
  if (!body || typeof body !== "string" || !body.trim()) return res.status(400).json({ message: "Answer text is required" });

  const answer = await StAnswer.create({
    topic: topic._id,
    author: req.user.id,
    body: body.trim(),
    code: typeof code === "string" ? code : "",
    files: Array.isArray(files) ? files : [],
    links: Array.isArray(links) ? links : [],
  });

  await StTopic.updateOne({ _id: topic._id }, { $inc: { answersCount: 1 }, ...(topic.status === "Open" ? { $set: { status: "In progress" } } : {}) });
  await answer.populate("author", AUTHOR_FIELDS);
  const profileMap = new Map([[String(req.user.id), await getOrCreateProfile(req.user.id)]]);

  res.status(201).json({
    message: topic.status === "Resolved" ? "Answer posted (topic already resolved, no points)" : "Answer posted",
    answer: serializeAnswer(answer, req.user.id, profileMap),
  });
}

// GET /api/study/topics/:id/answers - lists answers for a topic sorted by top, newest, or oldest.
export async function getAnswers(req, res) {
  const topic = await StTopic.findById(req.params.id);
  if (!topic) return res.status(404).json({ message: "Topic not found" });

  const sorts = { top: { isBest: -1, upvoteCount: -1, createdAt: 1 }, newest: { createdAt: -1 }, oldest: { createdAt: 1 } };
  const answers = await StAnswer.find({ topic: topic._id }).sort(sorts[req.query.sort] || sorts.top).populate("author", AUTHOR_FIELDS);
  const profileMap = await getProfileMap(answers.map((a) => a.author));
  res.json({ topicId: topic._id, status: topic.status, total: answers.length, answers: answers.map((a) => serializeAnswer(a, req.user.id, profileMap)) });
}

// PUT /api/study/answers/:id - edits an answer owned by the caller.
export async function updateAnswer(req, res) {
  const answer = await StAnswer.findById(req.params.id);
  if (!answer) return res.status(404).json({ message: "Answer not found" });
  if (String(answer.author) !== String(req.user.id)) return res.status(403).json({ message: "You can only edit your own answer" });

  const { body, code, files, links } = req.body || {};
  if (body !== undefined) {
    if (typeof body !== "string" || !body.trim()) return res.status(400).json({ message: "Answer text cannot be empty" });
    answer.body = body.trim();
  }
  if (code !== undefined) answer.code = String(code);
  if (files !== undefined) answer.files = Array.isArray(files) ? files : [];
  if (links !== undefined) answer.links = Array.isArray(links) ? links : [];

  await answer.save();
  await answer.populate("author", AUTHOR_FIELDS);
  const profileMap = await getProfileMap([answer.author]);
  res.json({ message: "Answer updated", answer: serializeAnswer(answer, req.user.id, profileMap) });
}

// POST /api/study/answers/:id/upvote - toggles upvote on another user's answer.
export async function toggleUpvote(req, res) {
  const answer = await StAnswer.findById(req.params.id);
  if (!answer) return res.status(404).json({ message: "Answer not found" });
  if (String(answer.author) === String(req.user.id)) return res.status(400).json({ message: "You cannot upvote your own answer" });

  let updated = await StAnswer.findOneAndUpdate({ _id: answer._id, upvotes: { $ne: req.user.id } }, { $addToSet: { upvotes: req.user.id }, $inc: { upvoteCount: 1 } }, { returnDocument: "after" });
  let upvoted = true;
  if (!updated) {
    updated = await StAnswer.findOneAndUpdate({ _id: answer._id, upvotes: req.user.id }, { $pull: { upvotes: req.user.id }, $inc: { upvoteCount: -1 } }, { returnDocument: "after" });
    upvoted = false;
  }
  res.json({ message: upvoted ? "Answer upvoted" : "Upvote removed", answerId: updated._id, upvoted, upvoteCount: updated.upvoteCount });
}

// PATCH /api/study/answers/:id/best - marks best answer, resolves topic, and awards accepted-answer reputation/badges.
export async function markBestAnswer(req, res) {
  const answer = await StAnswer.findById(req.params.id);
  if (!answer) return res.status(404).json({ message: "Answer not found" });

  const topic = await StTopic.findById(answer.topic);
  if (!topic) return res.status(404).json({ message: "Topic not found" });
  if (String(topic.author) !== String(req.user.id)) return res.status(403).json({ message: "Only the poster can mark the best answer" });

  const resolved = await StTopic.findOneAndUpdate({ _id: topic._id, bestAnswer: null }, { bestAnswer: answer._id, status: "Resolved", resolvedAt: new Date() }, { returnDocument: "after" });
  if (!resolved) return res.status(409).json({ message: "A best answer was already chosen for this topic" });

  answer.isBest = true;
  await answer.save();

  await Promise.all([getOrCreateProfile(answer.author), getOrCreateProfile(topic.author)]);
  await StProfile.updateOne({ user: answer.author }, { $inc: { reputation: BEST_ANSWER_POINTS, "stats.acceptedAnswers": 1, "stats.completedRequests": 1 } });
  await StProfile.updateOne({ user: topic.author }, { $inc: { "stats.completedRequests": 1 } });
  const newBadges = await awardBadges(answer.author);

  res.json({
    message: "Best answer marked. Topic resolved.",
    topic: { _id: resolved._id, status: resolved.status, bestAnswer: resolved.bestAnswer, resolvedAt: resolved.resolvedAt },
    reputation: { helper: answer.author, pointsAwarded: BEST_ANSWER_POINTS, reason: "Accepted best answer", newBadges },
  });
}

// DELETE /api/study/answers/:id - deletes a non-best answer owned by the caller.
export async function deleteAnswer(req, res) {
  const answer = await StAnswer.findById(req.params.id);
  if (!answer) return res.status(404).json({ message: "Answer not found" });
  if (String(answer.author) !== String(req.user.id)) return res.status(403).json({ message: "You can only delete your own answer" });
  if (answer.isBest) return res.status(400).json({ message: "The best answer cannot be deleted" });

  await answer.deleteOne();
  await StTopic.updateOne({ _id: answer.topic, answersCount: { $gt: 0 } }, { $inc: { answersCount: -1 } });
  res.json({ message: "Answer deleted", answerId: answer._id });
}
// ===== FEATURE: Study Section claims, answers, upvotes, and best answer - END =====
