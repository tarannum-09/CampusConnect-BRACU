// This controller handles helper claims and posting, listing, editing, and deleting answers.
import { StAnswer } from "../../models/study/answer.model.js";
import { StTopic } from "../../models/study/topic.model.js";
import { getOrCreateProfile, getProfileMap, publicUser } from "../../utils/study/profile.js";
import { safeNotify } from "../../utils/study/notify.js";
import { isStudyOrCampusAdmin } from "./wallet.controller.js";

const AUTHOR_FIELDS = "name tag";
const PAID_VISIBLE_STATUSES = ["Delivered", "Completed", "Disputed", "Refunded"];

// Checks whether a viewer can read answers on a topic (hides Paid answers until funded & delivered).
export function getAnswerVisibility(topic, user) {
  if (!topic || topic.requestType !== "Paid") return { visible: true, reason: "" };
  const userId = String(user?.id || user?._id || "");
  const isAdmin = isStudyOrCampusAdmin(user) || user?.role === "moderator";
  const isAccepted = (topic.selectedHelpers || []).some((id) => String(id) === userId);
  if (isAdmin || isAccepted || PAID_VISIBLE_STATUSES.includes(topic.status)) return { visible: true, reason: "" };
  const reason = topic.status === "Funded"
    ? "Escrow is funded. Waiting for the helper to mark work Delivered so you can view the answer."
    : "Answer is hidden until escrow is funded and the helper marks the work Delivered.";
  return { visible: false, reason };
}

// Checks whether a user is allowed to post an answer under Paid/Unpaid single-helper rules.
export function canUserAnswerTopic(topic, userId) {
  if (!topic || ["Closed", "Completed", "Refunded"].includes(topic.status)) return { ok: false, status: 400, message: "This topic is closed" };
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

// ===== FEATURE: Study Section claims and answers - START =====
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
  await safeNotify({ userId: topic.author, type: "claim", title: "Topic claimed", message: `${req.user.name} claimed "${topic.title}".`, link: `#/topics/${topic._id}` });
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
  const isPaidPending = topic.requestType === "Paid" && !PAID_VISIBLE_STATUSES.includes(topic.status);
  const noteMsg = isPaidPending
    ? `${req.user.name} submitted an answer on "${topic.title}". It unlocks after escrow is funded and marked Delivered.`
    : `${req.user.name} answered "${topic.title}".`;
  await safeNotify({ userId: topic.author, type: "reply", title: isPaidPending ? "Answer submitted (locked)" : "New answer posted", message: noteMsg, link: `#/topics/${topic._id}` });

  res.status(201).json({
    message: topic.status === "Resolved" ? "Answer posted (topic already resolved, no points)" : "Answer posted",
    answer: serializeAnswer(answer, req.user.id, profileMap),
  });
}

// GET /api/study/topics/:id/answers - lists answers for a topic (locks Paid answers until funded & delivered).
export async function getAnswers(req, res) {
  const topic = await StTopic.findById(req.params.id);
  if (!topic) return res.status(404).json({ message: "Topic not found" });
  const visibility = getAnswerVisibility(topic, req.user);
  if (!visibility.visible) {
    const total = await StAnswer.countDocuments({ topic: topic._id });
    return res.json({ topicId: topic._id, status: topic.status, total, locked: true, lockedMessage: visibility.reason, answers: [] });
  }
  const sorts = { top: { isBest: -1, upvoteCount: -1, createdAt: 1 }, newest: { createdAt: -1 }, oldest: { createdAt: 1 } };
  const answers = await StAnswer.find({ topic: topic._id }).sort(sorts[req.query.sort] || sorts.top).populate("author", AUTHOR_FIELDS);
  const profileMap = await getProfileMap(answers.map((a) => a.author));
  res.json({ topicId: topic._id, status: topic.status, total: answers.length, locked: false, lockedMessage: "", answers: answers.map((a) => serializeAnswer(a, req.user.id, profileMap)) });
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
// ===== FEATURE: Study Section claims and answers - END =====
