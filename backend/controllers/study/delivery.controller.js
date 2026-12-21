// This controller handles Paid topic delivery submission, confirmation, and escrow commission release.
import { StEscrow } from "../../models/study/escrow.model.js";
import { StProfile } from "../../models/study/profile.model.js";
import { StSettings } from "../../models/study/settings.model.js";
import { StTopic } from "../../models/study/topic.model.js";
import { autoConfirmHours, getActiveCommission, releaseEscrowFunds, runInTransaction } from "../../utils/study/ledger.js";
import { safeNotify } from "../../utils/study/notify.js";

// Creates an Error with an HTTP statusCode for clean controller responses.
function httpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

// Checks whether a Delivered topic has passed the configured auto-confirm timeout window.
export function isAutoConfirmDue(topic, hours = autoConfirmHours(), now = Date.now()) {
  if (!topic || topic.status !== "Delivered" || !topic.deliveredAt) return false;
  const elapsedMs = now - new Date(topic.deliveredAt).getTime();
  return elapsedMs >= hours * 60 * 60 * 1000;
}

// Loads and validates the Delivered topic and funded escrow before transactional settlement.
async function loadSettlementTarget(topicId, autoConfirmed, nowMs, session, deps) {
  const TopicModel = deps.TopicModel || StTopic;
  const EscrowModel = deps.EscrowModel || StEscrow;
  const topic = await TopicModel.findById(topicId, null, { session });
  if (!topic) throw httpError(404, "Topic not found");
  if (topic.requestType !== "Paid") throw httpError(400, "Only Paid topics use escrow delivery release");
  if (topic.status !== "Delivered") throw httpError(409, `Topic must be Delivered before confirming (currently ${topic.status})`);
  if (autoConfirmed && !isAutoConfirmDue(topic, deps.autoConfirmHours, nowMs)) {
    throw httpError(409, "Auto-confirm timeout has not elapsed yet");
  }
  const escrow = await EscrowModel.findOne({ topic: topicId, paymentStatus: "funded" }, null, { session });
  if (!escrow) throw httpError(409, "No funded SSLCOMMERZ escrow found for this topic");
  return { topic, escrow };
}

// Performs the transactional state changes and wallet release for a Delivered topic.
async function settleInSession(topicId, autoConfirmed, session, deps) {
  const TopicModel = deps.TopicModel || StTopic;
  const EscrowModel = deps.EscrowModel || StEscrow;
  const ProfileModel = deps.ProfileModel || StProfile;
  const SettingsModel = deps.SettingsModel || StSettings;
  const nowDate = new Date(deps.now ?? Date.now());
  const { topic, escrow } = await loadSettlementTarget(topicId, autoConfirmed, nowDate.getTime(), session, deps);
  const { commissionPercent } = await getActiveCommission(session, SettingsModel);

  const completed = await TopicModel.findOneAndUpdate(
    { _id: topicId, status: "Delivered" },
    { $set: { status: "Completed", completedAt: nowDate, resolvedAt: topic.resolvedAt || nowDate } },
    { returnDocument: "after", session }
  );
  if (!completed) throw httpError(409, "Topic has already been confirmed");

  const note = autoConfirmed ? "Auto-confirmed delivery after timeout" : "Seeker confirmed delivery";
  const split = await releaseEscrowFunds(
    { seekerId: escrow.seeker, helperId: escrow.helper, topicId: topic._id, escrowId: escrow._id, amount: escrow.amount, commissionPercent, note },
    session,
    deps
  );
  const releasedEscrow = await EscrowModel.findOneAndUpdate(
    { _id: escrow._id, paymentStatus: "funded" },
    { $set: { paymentStatus: "released", releasedAt: nowDate, commissionPercent: split.commissionPercent, commissionAmount: split.commissionAmount, helperAmount: split.helperAmount } },
    { returnDocument: "after", session }
  );
  if (!releasedEscrow) throw httpError(409, "Escrow has already been released");

  await ProfileModel.findOneAndUpdate({ user: escrow.helper }, { $inc: { "stats.completedRequests": 1 } }, { upsert: true, returnDocument: "after", setDefaultsOnInsert: true, session });
  return { topic: completed, escrow: releasedEscrow, split };
}

// Atomically settles a Delivered topic inside a MongoDB transaction (NFN 2).
export async function settleTopicDelivery(topicId, options = {}, deps = {}) {
  const autoConfirmed = Boolean(options.autoConfirmed);
  return runInTransaction((session) => settleInSession(topicId, autoConfirmed, session, deps), deps.startSession);
}

// ===== FEATURE: Study Section delivery and commission release (FN 3.3) - START =====
// PATCH /api/study/topics/:id/deliver - lets the accepted helper mark a Funded topic Delivered.
export async function markTopicDelivered(req, res) {
  const topic = await StTopic.findById(req.params.id);
  if (!topic) return res.status(404).json({ message: "Topic not found" });
  if (topic.requestType !== "Paid") return res.status(400).json({ message: "Only Paid topics can be marked Delivered" });

  const isHelper = (topic.selectedHelpers || []).some((id) => String(id) === String(req.user.id));
  if (!isHelper) return res.status(403).json({ message: "Only the accepted helper can mark this topic Delivered" });

  const updated = await StTopic.findOneAndUpdate(
    { _id: topic._id, requestType: "Paid", status: "Funded", selectedHelpers: req.user.id },
    { $set: { status: "Delivered", deliveredAt: new Date() } },
    { returnDocument: "after" }
  );
  if (!updated) return res.status(409).json({ message: `Topic must be Funded before marking Delivered (currently ${topic.status})` });
  await safeNotify({ userId: topic.author, type: "payment", title: "Work delivered", message: `The helper marked "${topic.title}" as Delivered. Please review and confirm.`, link: `#/topics/${topic._id}` });
  res.json({ message: "Work marked as Delivered. Waiting for seeker confirmation.", topic: updated });
}

// PATCH /api/study/topics/:id/confirm-delivery - confirms delivery (or auto-confirms after timeout) and releases escrow.
export async function confirmTopicDelivery(req, res) {
  const topic = await StTopic.findById(req.params.id);
  if (!topic) return res.status(404).json({ message: "Topic not found" });
  if (topic.requestType !== "Paid") return res.status(400).json({ message: "Only Paid topics use delivery confirmation" });
  const isOwner = String(topic.author) === String(req.user.id);
  const isHelper = (topic.selectedHelpers || []).some((id) => String(id) === String(req.user.id));
  const isAdmin = ["admin", "campus_admin"].includes(req.user?.role);
  if (!isOwner && !isHelper && !isAdmin) return res.status(403).json({ message: "Only the seeker can confirm delivery" });
  if (!isOwner && !isAutoConfirmDue(topic)) return res.status(403).json({ message: `Only the seeker can confirm before the ${autoConfirmHours()}h auto-confirm timeout` });

  try {
    const { topic: completed, escrow, split } = await settleTopicDelivery(topic._id, { autoConfirmed: !isOwner });
    await safeNotify({ userId: escrow.helper, type: "payment", title: "Escrow released", message: `৳${split.helperAmount} released for "${topic.title}" (commission ৳${split.commissionAmount}).`, link: "#/wallet" });
    await safeNotify({ userId: escrow.seeker, type: "payment", title: "Delivery confirmed", message: `Escrow for "${topic.title}" was released to the helper.`, link: `#/topics/${topic._id}` });
    return res.json({ message: `Delivery confirmed. Released ৳${split.helperAmount} to helper (commission ৳${split.commissionAmount} at ${split.commissionPercent}%).`, topic: completed, escrow, settlement: split });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ message: err.message });
    throw err;
  }
}

// Auto-confirms every Delivered Paid topic past the timeout window (e.g. 72 hours).
export async function autoConfirmExpiredDeliveries(deps = {}) {
  const TopicModel = deps.TopicModel || StTopic;
  const hours = deps.autoConfirmHours ?? autoConfirmHours();
  const now = deps.now ?? Date.now();
  const cutoff = new Date(now - hours * 60 * 60 * 1000);
  const expired = await TopicModel.find({ requestType: "Paid", status: "Delivered", deliveredAt: { $lte: cutoff } });

  let confirmed = 0;
  const errors = [];
  for (const topic of expired) {
    try {
      const settled = await settleTopicDelivery(topic._id, { autoConfirmed: true }, { ...deps, autoConfirmHours: hours, now });
      if (!deps.startSession) {
        await safeNotify({ userId: settled.escrow.helper, type: "payment", title: "Escrow auto-released", message: `৳${settled.split.helperAmount} auto-released for "${topic.title}".`, link: "#/wallet" });
      }
      confirmed += 1;
    } catch (err) {
      errors.push({ topicId: String(topic._id), message: err.message });
    }
  }
  return { checked: expired.length, confirmed, errors };
}
// ===== FEATURE: Study Section delivery and commission release (FN 3.3) - END =====
