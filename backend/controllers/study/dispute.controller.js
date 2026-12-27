// This controller handles raising Study escrow disputes, listing disputes, and admin resolution.
import { StDispute } from "../../models/study/dispute.model.js";
import { StEscrow } from "../../models/study/escrow.model.js";
import { StProfile } from "../../models/study/profile.model.js";
import { StSettings } from "../../models/study/settings.model.js";
import { StTopic } from "../../models/study/topic.model.js";
import { applyDisputeStats, computeDisputeSettlement, settleDisputeEscrow, validateDisputeInput, validateResolutionInput } from "../../utils/study/dispute-ledger.js";
import { getActiveCommission, runInTransaction } from "../../utils/study/ledger.js";
import { safeNotify } from "../../utils/study/notify.js";
import { isStudyOrCampusAdmin } from "./wallet.controller.js";

export { validateDisputeInput, validateResolutionInput };

// Creates an Error with an HTTP statusCode for clean controller responses.
function httpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

// Locks an Open dispute and loads its active funded escrow inside the session.
async function loadOpenDisputeAndEscrow(disputeId, session, DisputeModel, EscrowModel) {
  const dispute = await DisputeModel.findById(disputeId, null, { session });
  if (!dispute) throw httpError(404, "Dispute not found");
  if (dispute.status !== "Open") throw httpError(409, "This dispute has already been resolved");
  const escrow = await EscrowModel.findOne({ _id: dispute.escrow, paymentStatus: "funded" }, null, { session });
  if (!escrow) throw httpError(409, "No active funded escrow found for this dispute");
  return { dispute, escrow };
}

// Performs transactional dispute resolution, escrow settlement, and lost-dispute penalty update.
async function resolveInSession(disputeId, adminId, input, session, deps) {
  const DisputeModel = deps.DisputeModel || StDispute;
  const TopicModel = deps.TopicModel || StTopic;
  const EscrowModel = deps.EscrowModel || StEscrow;
  const ProfileModel = deps.ProfileModel || StProfile;
  const nowDate = new Date(deps.now ?? Date.now());
  const { dispute, escrow } = await loadOpenDisputeAndEscrow(disputeId, session, DisputeModel, EscrowModel);
  const { commissionPercent } = await getActiveCommission(session, deps.SettingsModel || StSettings);
  const settlement = computeDisputeSettlement(escrow.amount, input.resolution, input.seekerPercent, input.helperPercent, commissionPercent);
  const resolvedDispute = await DisputeModel.findOneAndUpdate(
    { _id: disputeId, status: "Open" },
    { $set: { status: "Resolved", resolution: settlement.resolution, seekerPercent: settlement.seekerPercent, helperPercent: settlement.helperPercent, adminNote: input.adminNote, resolvedBy: adminId, resolvedAt: nowDate } },
    { returnDocument: "after", session }
  );
  if (!resolvedDispute) throw httpError(409, "This dispute has already been resolved");

  await settleDisputeEscrow({ seekerId: escrow.seeker, helperId: escrow.helper, topicId: dispute.topic, escrowId: escrow._id, settlement, note: input.adminNote || "Dispute resolved" }, session, deps);
  const topic = await TopicModel.findOneAndUpdate({ _id: dispute.topic }, { $set: { status: settlement.topicStatus, completedAt: nowDate, resolvedAt: nowDate } }, { returnDocument: "after", session });
  const settledEscrow = await EscrowModel.findOneAndUpdate(
    { _id: escrow._id, paymentStatus: "funded" },
    { $set: { paymentStatus: settlement.escrowStatus, releasedAt: nowDate, commissionPercent: settlement.commissionPercent, commissionAmount: settlement.commissionAmount, helperAmount: settlement.helperAmount } },
    { returnDocument: "after", session }
  );
  await applyDisputeStats(escrow, settlement, session, ProfileModel);
  return { dispute: resolvedDispute, topic, escrow: settledEscrow, settlement };
}

// Atomically resolves an Open dispute inside a MongoDB transaction (NFN 2).
export async function resolveDisputeById(disputeId, adminId, input, deps = {}) {
  return runInTransaction((session) => resolveInSession(disputeId, adminId, input, session, deps), deps.startSession);
}

// ===== FEATURE: Study Section disputes and admin resolution (FN 3.5) - START =====
// POST /api/study/topics/:id/disputes - raises a dispute and freezes Funded/Delivered escrow.
export async function raiseDispute(req, res) {
  const topic = await StTopic.findById(req.params.id);
  if (!topic) return res.status(404).json({ message: "Topic not found" });
  if (topic.requestType !== "Paid") return res.status(400).json({ message: "Only Paid topics can be disputed" });
  const isOwner = String(topic.author) === String(req.user.id);
  const helperId = topic.selectedHelpers?.[0];
  const isHelper = Boolean(helperId && String(helperId) === String(req.user.id));
  if (!isOwner && !isHelper) return res.status(403).json({ message: "Only the seeker or accepted helper can raise a dispute" });
  const { error, data } = validateDisputeInput(req.body);
  if (error) return res.status(400).json({ message: error });

  try {
    const result = await runInTransaction(async (session) => {
      const escrow = await StEscrow.findOne({ topic: topic._id, paymentStatus: "funded" }, null, { session });
      if (!escrow) throw httpError(409, "No active funded SSLCOMMERZ escrow found for this topic");
      const lockedTopic = await StTopic.findOneAndUpdate(
        { _id: topic._id, requestType: "Paid", status: { $in: ["Funded", "Delivered"] } },
        { $set: { status: "Disputed" } },
        { returnDocument: "after", session }
      );
      if (!lockedTopic) throw httpError(409, `Only Funded or Delivered topics can be disputed (currently ${topic.status})`);
      const [dispute] = await StDispute.create([{ topic: topic._id, escrow: escrow._id, raisedBy: req.user.id, againstUser: isOwner ? helperId : topic.author, reason: data.reason, evidence: data.evidence }], { session });
      return { dispute, topic: lockedTopic };
    });
    const againstUser = isOwner ? helperId : topic.author;
    await safeNotify({ userId: againstUser, type: "dispute", title: "Dispute opened", message: `A dispute was raised on "${topic.title}". Escrow is frozen pending review.`, link: "#/disputes" });
    return res.status(201).json({ message: "Dispute raised. Escrow is frozen pending admin review.", ...result });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ message: err.message });
    if (err.code === 11000) return res.status(409).json({ message: "An open dispute already exists for this topic" });
    throw err;
  }
}

// GET /api/study/disputes - lists all disputes for admins, or only involved disputes for users.
export async function listDisputes(req, res) {
  const isAdmin = isStudyOrCampusAdmin(req.user);
  const filter = isAdmin ? {} : { $or: [{ raisedBy: req.user.id }, { againstUser: req.user.id }] };
  if (["Open", "Resolved"].includes(req.query?.status)) filter.status = req.query.status;

  const disputes = await StDispute.find(filter)
    .sort({ status: 1, createdAt: -1 })
    .populate("topic", "title course status agreedPrice")
    .populate("escrow", "tranId amount paymentStatus commissionPercent commissionAmount helperAmount")
    .populate("raisedBy", "name tag")
    .populate("againstUser", "name tag")
    .populate("resolvedBy", "name role");
  res.json({ total: disputes.length, disputes });
}

// PATCH /api/study/disputes/:id/resolve - admin resolves an Open dispute and settles escrow.
export async function resolveDispute(req, res) {
  const { error, data } = validateResolutionInput(req.body);
  if (error) return res.status(400).json({ message: error });
  try {
    const result = await resolveDisputeById(req.params.id, req.user.id, data);
    const { settlement, escrow } = result;
    let label = `Split ${settlement.seekerPercent}% : ${settlement.helperPercent}%`;
    if (settlement.resolution === "release") label = "Helper is right";
    if (settlement.resolution === "full_refund") label = "Poster is right";
    await Promise.all([
      safeNotify({ userId: escrow.seeker, type: settlement.refundAmount > 0 ? "payment" : "dispute", title: "Dispute resolved", message: `Outcome: ${label}. Refund: ৳${settlement.refundAmount || 0}.`, link: "#/wallet" }),
      safeNotify({ userId: escrow.helper, type: settlement.helperAmount > 0 ? "payment" : "dispute", title: "Dispute resolved", message: `Outcome: ${label}. Released: ৳${settlement.helperAmount || 0}.`, link: "#/wallet" }),
    ]);
    return res.json({ message: `Dispute resolved (${label}).`, ...result });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ message: err.message });
    throw err;
  }
}
// ===== FEATURE: Study Section disputes and admin resolution (FN 3.5) - END =====
