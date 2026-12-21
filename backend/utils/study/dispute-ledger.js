// This helper calculates and applies atomic wallet settlements for resolved Study disputes.
import { StTransaction } from "../../models/study/transaction.model.js";
import { StWallet } from "../../models/study/wallet.model.js";
import { ensureWallet, roundMoney, splitEscrowAmount, writeLedgerEntry } from "./ledger.js";

// ===== FEATURE: Study Section dispute settlement helper (FN 3.5 & NFN 2) - START =====
// Computes refund, helper payout, commission, resulting statuses, and losing party for a resolution.
export function computeDisputeSettlement(amount, resolution, seekerPercent, helperPercent, commissionPercent) {
  const total = roundMoney(amount);
  const pct = roundMoney(commissionPercent);

  if (resolution === "full_refund") {
    return {
      total, resolution, seekerPercent: 100, helperPercent: 0,
      refundAmount: total, helperGross: 0, commissionPercent: pct, commissionAmount: 0, helperAmount: 0,
      topicStatus: "Refunded", escrowStatus: "refunded", loser: "helper",
    };
  }
  if (resolution === "release") {
    const split = splitEscrowAmount(total, pct);
    return {
      total, resolution, seekerPercent: 0, helperPercent: 100,
      refundAmount: 0, helperGross: total, commissionPercent: split.commissionPercent, commissionAmount: split.commissionAmount, helperAmount: split.helperAmount,
      topicStatus: "Completed", escrowStatus: "released", loser: "seeker",
    };
  }

  const sPct = roundMoney(seekerPercent);
  const hPct = roundMoney(helperPercent);
  const refundAmount = roundMoney((total * sPct) / 100);
  const helperGross = roundMoney(total - refundAmount);
  const split = splitEscrowAmount(helperGross, pct);
  const majorityRefund = refundAmount > helperGross;
  return {
    total, resolution: "partial_split", seekerPercent: sPct, helperPercent: hPct,
    refundAmount, helperGross, commissionPercent: split.commissionPercent, commissionAmount: split.commissionAmount, helperAmount: split.helperAmount,
    topicStatus: majorityRefund ? "Refunded" : "Completed",
    escrowStatus: majorityRefund ? "refunded" : "released",
    loser: null,
  };
}

// Writes the append-only refund, release, and commission entries for a resolved dispute.
async function writeDisputeEntries({ seekerId, helperId, topicId, escrowId, settlement, note }, session, TransactionModel) {
  const prefix = note || `Dispute resolved (${settlement.resolution})`;
  if (settlement.refundAmount > 0) {
    await writeLedgerEntry(
      { user: seekerId, topic: topicId, escrow: escrowId, type: "refund", amount: settlement.refundAmount, direction: "credit", note: `${prefix} · refund ${settlement.seekerPercent}%` },
      session,
      TransactionModel
    );
  }
  if (settlement.resolution === "release") {
    await writeLedgerEntry(
      { user: seekerId, topic: topicId, escrow: escrowId, type: "release", amount: settlement.total, direction: "debit", note: `${prefix} · released to helper` },
      session,
      TransactionModel
    );
  }
  if (settlement.helperAmount > 0) {
    await writeLedgerEntry(
      { user: helperId, topic: topicId, escrow: escrowId, type: "release", amount: settlement.helperAmount, direction: "credit", note: `${prefix} · helper ${settlement.helperPercent}% after ${settlement.commissionPercent}% commission` },
      session,
      TransactionModel
    );
  }
  if (settlement.commissionAmount > 0) {
    await writeLedgerEntry(
      { user: helperId, topic: topicId, escrow: escrowId, type: "commission", amount: settlement.commissionAmount, direction: "debit", note: `Platform commission (${settlement.commissionPercent}% of ৳${settlement.helperGross})` },
      session,
      TransactionModel
    );
  }
}

// Atomically clears held escrow balance and applies dispute settlement entries inside a session.
export async function settleDisputeEscrow({ seekerId, helperId, topicId, escrowId, settlement, note }, session, deps = {}) {
  const WalletModel = deps.WalletModel || StWallet;
  const TransactionModel = deps.TransactionModel || StTransaction;

  const debited = await WalletModel.findOneAndUpdate(
    { user: seekerId, escrowBalance: { $gte: settlement.total } },
    { $inc: { escrowBalance: -settlement.total } },
    { returnDocument: "after", session }
  );
  if (!debited) {
    const err = new Error("Insufficient held escrow balance to resolve dispute");
    err.statusCode = 409;
    throw err;
  }

  if (settlement.helperAmount > 0) {
    await ensureWallet(helperId, session, WalletModel);
    await WalletModel.findOneAndUpdate(
      { user: helperId },
      { $inc: { earnedBalance: settlement.helperAmount } },
      { returnDocument: "after", session }
    );
  }

  await writeDisputeEntries({ seekerId, helperId, topicId, escrowId, settlement, note }, session, TransactionModel);
  return settlement;
}
// Atomically updates lostDisputes/completedRequests stats based on dispute outcome.
export async function applyDisputeStats(escrow, settlement, session, ProfileModel) {
  const opts = { upsert: true, returnDocument: "after", setDefaultsOnInsert: true, session };
  if (settlement.loser === "helper") {
    await ProfileModel.findOneAndUpdate({ user: escrow.helper }, { $inc: { "stats.lostDisputes": 1 } }, opts);
  }
  if (settlement.loser === "seeker") {
    await ProfileModel.findOneAndUpdate({ user: escrow.seeker }, { $inc: { "stats.lostDisputes": 1 } }, opts);
    await ProfileModel.findOneAndUpdate({ user: escrow.helper }, { $inc: { "stats.completedRequests": 1 } }, opts);
  }
}

const RESOLUTIONS = ["full_refund", "partial_split", "release"];

// Validates dispute reason and optional evidence text.
export function validateDisputeInput(body = {}) {
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  const rawEvidence = Array.isArray(body.evidence) ? body.evidence.join("\n") : body.evidence;
  const evidence = typeof rawEvidence === "string" ? rawEvidence.trim() : "";
  if (!reason) return { error: "A dispute reason is required" };
  if (reason.length > 1000) return { error: "Dispute reason must be 1000 characters or fewer" };
  if (evidence.length > 2000) return { error: "Evidence must be 2000 characters or fewer" };
  return { data: { reason, evidence } };
}

// Validates admin resolution type, optional split percentages, and admin note.
export function validateResolutionInput(body = {}) {
  const resolution = body.resolution;
  const adminNote = typeof body.adminNote === "string" ? body.adminNote.trim() : "";
  if (!RESOLUTIONS.includes(resolution)) return { error: `Resolution must be one of: ${RESOLUTIONS.join(", ")}` };
  if (adminNote.length > 1000) return { error: "Admin note must be 1000 characters or fewer" };
  if (resolution !== "partial_split") {
    return { data: { resolution, seekerPercent: resolution === "full_refund" ? 100 : 0, helperPercent: resolution === "release" ? 100 : 0, adminNote } };
  }
  const sPct = Number(body.seekerPercent);
  const hPct = Number(body.helperPercent);
  if (!Number.isFinite(sPct) || !Number.isFinite(hPct) || sPct < 0 || hPct < 0) return { error: "Split percentages must be valid non-negative numbers" };
  if (Math.round((sPct + hPct) * 100) !== 10000) return { error: "seekerPercent and helperPercent must sum to 100" };
  return { data: { resolution, seekerPercent: roundMoney(sPct), helperPercent: roundMoney(hPct), adminNote } };
}

// ===== FEATURE: Study Section dispute settlement helper (FN 3.5 & NFN 2) - END =====
