// This controller validates SSLCOMMERZ returns and IPN messages before funding Study escrows.
import { getStudyPaymentSettings, studyPaymentReturnUrl } from "../../config/study/payment-settings.js";
import { StEscrow } from "../../models/study/escrow.model.js";
import { StTopic } from "../../models/study/topic.model.js";
import { holdEscrowFunds, runInTransaction } from "../../utils/study/ledger.js";
import { safeNotify } from "../../utils/study/notify.js";

// ===== FEATURE: Study Section SSLCOMMERZ validation and callbacks - START =====
// Checks that an SSLCOMMERZ validation response matches this exact pending escrow and BDT amount.
export function paymentMatchesEscrow(escrow, validationId, payment) {
  if (!escrow || !payment || typeof payment !== "object") return false;
  const amountMatches = Math.round(Number(payment.amount) * 100) === Math.round(Number(escrow.amount) * 100);
  return ["VALID", "VALIDATED"].includes(payment.status)
    && payment.tran_id === escrow.tranId
    && payment.val_id === validationId
    && payment.currency === "BDT"
    && payment.currency_type === "BDT"
    && amountMatches;
}

// Verifies the transaction directly against SSLCOMMERZ validationserverAPI.php.
async function validateEscrowPayment(escrow, validationId) {
  if (typeof validationId !== "string" || !validationId) return false;
  const settings = getStudyPaymentSettings();
  if (settings.error) return false;

  const url = new URL(`${settings.gatewayBase}/validator/api/validationserverAPI.php`);
  url.search = new URLSearchParams({
    val_id: validationId,
    store_id: settings.storeId,
    store_passwd: settings.storePassword,
    format: "json",
  });
  try {
    const response = await fetch(url);
    if (!response.ok) return false;
    const payment = await response.json();
    return paymentMatchesEscrow(escrow, validationId, payment);
  } catch {
    return false;
  }
}

// Performs the transactional escrow funding, topic state change, and seeker hold entry.
async function applyEscrowFunding(escrow, validationId, session, deps) {
  const EscrowModel = deps.EscrowModel || StEscrow;
  const TopicModel = deps.TopicModel || StTopic;
  const fundedEscrow = await EscrowModel.findOneAndUpdate(
    { _id: escrow._id, paymentStatus: "pending" },
    { $set: { paymentStatus: "funded", valId: validationId, fundedAt: new Date() } },
    { returnDocument: "after", session }
  );
  if (!fundedEscrow) {
    const latest = await EscrowModel.findById(escrow._id, null, { session });
    return latest?.paymentStatus === "funded" && latest.valId === validationId;
  }

  const fundedTopic = await TopicModel.findOneAndUpdate(
    { _id: escrow.topic, status: "Assigned" },
    { $set: { status: "Funded" } },
    { returnDocument: "after", session }
  );
  if (!fundedTopic) {
    const latestTopic = await TopicModel.findById(escrow.topic, null, { session });
    if (latestTopic?.status === "Funded") return true;
    throw new Error("ESCROW_TOPIC_CONFLICT");
  }

  const seekerId = fundedEscrow.seeker || escrow.seeker;
  await holdEscrowFunds({ seekerId, topicId: fundedEscrow.topic, escrowId: fundedEscrow._id, amount: fundedEscrow.amount, note: `SSLCOMMERZ escrow hold (${fundedEscrow.tranId})` }, session, deps);
  return true;
}

// Atomically marks an escrow funded, moves its topic to Funded, and records the escrow hold (NFN 2 & 3).
export async function confirmEscrowFunding(escrow, validationId, deps = {}) {
  if (escrow.paymentStatus === "funded") return escrow.valId === validationId;
  try {
    return await runInTransaction((session) => applyEscrowFunding(escrow, validationId, session, deps), deps.startSession);
  } catch (err) {
    if (err.message === "ESCROW_TOPIC_CONFLICT") return false;
    throw err;
  }
}

// Sends idempotent payment-funded notifications to seeker and helper after escrow funding.
async function notifyEscrowFunded(escrow) {
  const link = `#/topics/${escrow.topic}`;
  const key = `escrow-funded:${escrow._id}`;
  await Promise.all([
    safeNotify({ userId: escrow.seeker, type: "payment", title: "Escrow funded", message: `Your ৳${escrow.amount} SSLCOMMERZ escrow payment is now held safely.`, link, reminderKey: key }),
    safeNotify({ userId: escrow.helper, type: "payment", title: "Escrow funded — start work", message: `৳${escrow.amount} escrow is funded. You can deliver your solution now.`, link, reminderKey: key }),
  ]);
}

// POST /api/study/payments/sslcommerz/success - verifies return callback and redirects student back.
export async function paymentSuccess(req, res) {
  const tranId = req.body?.tran_id;
  const valId = req.body?.val_id;
  const escrow = typeof tranId === "string" ? await StEscrow.findOne({ tranId }) : null;
  const origin = process.env.CLIENT_ORIGIN || "http://localhost:5173";

  if (!escrow || !valId || !(await validateEscrowPayment(escrow, valId))) {
    return res.redirect(303, studyPaymentReturnUrl(origin, escrow?.topic || "", "failed"));
  }
  const confirmed = await confirmEscrowFunding(escrow, valId);
  if (confirmed) await notifyEscrowFunded(escrow);
  return res.redirect(303, studyPaymentReturnUrl(origin, escrow.topic, confirmed ? "success" : "failed"));
}

// POST /api/study/payments/sslcommerz/fail|cancel - marks non-funded escrow attempt and redirects back.
export function paymentNotCompleted(result) {
  return async (req, res) => {
    const tranId = req.body?.tran_id;
    const origin = process.env.CLIENT_ORIGIN || "http://localhost:5173";
    const escrow = typeof tranId === "string"
      ? await StEscrow.findOneAndUpdate({ tranId, paymentStatus: "pending" }, { $set: { paymentStatus: result } }, { returnDocument: "after" })
      : null;
    if (escrow) await safeNotify({ userId: escrow.seeker, type: "payment", title: `Escrow payment ${result}`, message: `Your ৳${escrow.amount} SSLCOMMERZ attempt (${escrow.tranId}) was ${result}.`, link: `#/topics/${escrow.topic}` });
    const fallback = escrow || (typeof tranId === "string" ? await StEscrow.findOne({ tranId }) : null);
    return res.redirect(303, studyPaymentReturnUrl(origin, fallback?.topic || "", result));
  };
}

// POST /api/study/payments/sslcommerz/ipn - handles server-to-server SSLCOMMERZ IPN notifications.
export async function paymentNotification(req, res) {
  const tranId = req.body?.tran_id;
  const valId = req.body?.val_id;
  const escrow = typeof tranId === "string" ? await StEscrow.findOne({ tranId }) : null;
  if (!escrow) return res.status(404).send("Escrow not found");
  if (!valId || !(await validateEscrowPayment(escrow, valId))) return res.status(502).send("Payment could not be validated");
  if (!(await confirmEscrowFunding(escrow, valId))) return res.status(409).send("Escrow funding conflict");
  await notifyEscrowFunded(escrow);
  return res.status(200).send("OK");
}
// ===== FEATURE: Study Section SSLCOMMERZ validation and callbacks - END =====
