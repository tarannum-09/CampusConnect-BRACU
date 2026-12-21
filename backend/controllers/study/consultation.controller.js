// This controller handles private Study consultations, accept/decline responses, and 1-to-1 chat.
import mongoose from "mongoose";
import { User } from "../../models/user.model.js";
import { StConsultation } from "../../models/study/consultation.model.js";
import { StMessage } from "../../models/study/message.model.js";
import { StTopic } from "../../models/study/topic.model.js";
import { safeNotify } from "../../utils/study/notify.js";

// Validates a new consultation request payload (helperId, optional topicId, message).
export function validateConsultationInput(body = {}, seekerId = "") {
  const helperId = typeof body.helperId === "string" ? body.helperId.trim() : "";
  const topicId = typeof body.topicId === "string" ? body.topicId.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (!helperId || !mongoose.isValidObjectId(helperId)) return { error: "A valid helperId is required" };
  if (String(helperId) === String(seekerId)) return { error: "You cannot request a consultation with yourself" };
  if (topicId && !mongoose.isValidObjectId(topicId)) return { error: "Invalid topicId" };
  if (!message) return { error: "A short message is required" };
  if (message.length > 1000) return { error: "Message must be 1000 characters or fewer" };
  return { data: { helperId, topicId: topicId || null, message } };
}

// Validates a helper's accept or decline decision.
export function validateConsultationDecision(decision) {
  if (decision === "accept") return { status: "Accepted" };
  if (decision === "decline") return { status: "Declined" };
  return { error: "Action must be 'accept' or 'decline'" };
}

// Validates a single 1-to-1 consultation chat message.
export function validateMessageBody(body = {}) {
  const text = typeof body.body === "string" ? body.body.trim() : "";
  if (!text) return { error: "Message cannot be empty" };
  if (text.length > 2000) return { error: "Message must be 2000 characters or fewer" };
  return { text };
}

// Checks whether a user is a participant of an Accepted consultation.
export function checkChatAccess(consultation, userId) {
  if (!consultation) return { status: 404, message: "Consultation not found" };
  const me = String(userId);
  const seekerId = String(consultation.seeker?._id || consultation.seeker);
  const helperId = String(consultation.helper?._id || consultation.helper);
  if (me !== seekerId && me !== helperId) return { status: 403, message: "Only the seeker and helper can access this chat" };
  if (consultation.status !== "Accepted") return { status: 409, message: "Chat is available only after the consultation is Accepted" };
  return { ok: true };
}

// ===== FEATURE: Study Section private consultation and 1-to-1 chat (FN 4.1) - START =====
// POST /api/study/consultations - requests a private consultation with a helper.
export async function requestConsultation(req, res) {
  const { error, data } = validateConsultationInput(req.body, req.user.id);
  if (error) return res.status(400).json({ message: error });
  const helper = await User.findById(data.helperId).select("name");
  if (!helper) return res.status(404).json({ message: "Helper not found" });
  if (data.topicId && !(await StTopic.findById(data.topicId).select("_id"))) {
    return res.status(404).json({ message: "Linked topic not found" });
  }
  const existing = await StConsultation.findOne({ seeker: req.user.id, helper: data.helperId, topic: data.topicId, status: { $in: ["Pending", "Accepted"] } });
  if (existing) return res.status(409).json({ message: "An active consultation request already exists with this helper" });

  const consultation = await StConsultation.create({ seeker: req.user.id, helper: data.helperId, topic: data.topicId, message: data.message });
  await consultation.populate([{ path: "seeker", select: "name tag" }, { path: "helper", select: "name tag" }, { path: "topic", select: "title course" }]);
  await safeNotify({ userId: data.helperId, type: "session", title: "New consultation request", message: `${req.user.name} requested a private consultation.`, link: "#/consultations" });
  res.status(201).json({ message: `Consultation request sent to ${helper.name}`, consultation });
}

// GET /api/study/consultations - lists consultations where the user is seeker or helper.
export async function listConsultations(req, res) {
  const filter = { $or: [{ seeker: req.user.id }, { helper: req.user.id }] };
  if (["Pending", "Accepted", "Declined", "Closed"].includes(req.query?.status)) filter.status = req.query.status;
  const consultations = await StConsultation.find(filter)
    .sort({ createdAt: -1 })
    .populate("seeker", "name tag")
    .populate("helper", "name tag")
    .populate("topic", "title course status");
  res.json({ total: consultations.length, consultations });
}

// PATCH /api/study/consultations/:id/respond - lets the requested helper accept or decline once.
export async function respondConsultation(req, res) {
  const decision = validateConsultationDecision(req.body?.action);
  if (decision.error) return res.status(400).json({ message: decision.error });
  const current = await StConsultation.findById(req.params.id);
  if (!current) return res.status(404).json({ message: "Consultation not found" });
  if (String(current.helper) !== String(req.user.id)) return res.status(403).json({ message: "Only the requested helper can respond" });

  const updated = await StConsultation.findOneAndUpdate(
    { _id: current._id, helper: req.user.id, status: "Pending" },
    { $set: { status: decision.status } },
    { returnDocument: "after" }
  ).populate("seeker", "name tag").populate("helper", "name tag").populate("topic", "title course status");
  if (!updated) return res.status(409).json({ message: `Consultation is already ${current.status}` });
  await safeNotify({ userId: current.seeker, type: "session", title: `Consultation ${decision.status.toLowerCase()}`, message: `${req.user.name} ${decision.status.toLowerCase()} your consultation request.`, link: "#/consultations" });
  res.json({ message: `Consultation ${decision.status.toLowerCase()}`, consultation: updated });
}

// GET /api/study/consultations/:id/messages - returns 1-to-1 chat history for Accepted consultations.
export async function getMessages(req, res) {
  const consultation = await StConsultation.findById(req.params.id);
  const access = checkChatAccess(consultation, req.user.id);
  if (!access.ok) return res.status(access.status).json({ message: access.message });
  const messages = await StMessage.find({ consultation: consultation._id }).sort({ createdAt: 1 }).populate("sender", "name tag");
  res.json({ total: messages.length, messages });
}

// POST /api/study/consultations/:id/messages - sends a rate-limited 1-to-1 chat message.
export async function postMessage(req, res) {
  const { error, text } = validateMessageBody(req.body);
  if (error) return res.status(400).json({ message: error });
  const consultation = await StConsultation.findById(req.params.id);
  const access = checkChatAccess(consultation, req.user.id);
  if (!access.ok) return res.status(access.status).json({ message: access.message });
  const saved = await StMessage.create({ consultation: consultation._id, sender: req.user.id, body: text });
  await saved.populate("sender", "name tag");
  const recipientId = String(consultation.seeker) === String(req.user.id) ? consultation.helper : consultation.seeker;
  await safeNotify({ userId: recipientId, type: "reply", title: "New consultation message", message: `${req.user.name} sent a message in your private consultation.`, link: "#/consultations" });
  res.status(201).json({ message: saved });
}
// ===== FEATURE: Study Section private consultation and 1-to-1 chat (FN 4.1) - END =====
