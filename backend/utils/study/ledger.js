// This helper runs atomic MongoDB transactions for Study Section wallet balances and ledger rows.
import mongoose from "mongoose";
import { DEFAULT_AUTO_CONFIRM_HOURS, DEFAULT_COMMISSION_PERCENT } from "../../config/study/constants.js";
import { StSettings } from "../../models/study/settings.model.js";
import { StTransaction } from "../../models/study/transaction.model.js";
import { StWallet } from "../../models/study/wallet.model.js";

// ===== FEATURE: Study Section atomic ledger helper (NFN 2) - START =====
// Rounds a numeric currency value to two decimal places to avoid floating-point drift.
export const roundMoney = (value) => Math.round(Number(value || 0) * 100) / 100;

// Reads the fallback commission percentage from ST_COMMISSION_PERCENT or defaults to 10%.
export function defaultCommissionPercent() {
  const raw = Number(process.env.ST_COMMISSION_PERCENT);
  if (Number.isFinite(raw) && raw >= 0 && raw <= 100) return roundMoney(raw);
  return DEFAULT_COMMISSION_PERCENT;
}

// Reads the delivery auto-confirm timeout in hours from ST_AUTO_CONFIRM_HOURS or defaults to 72h.
export function autoConfirmHours() {
  const raw = Number(process.env.ST_AUTO_CONFIRM_HOURS);
  return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_AUTO_CONFIRM_HOURS;
}

// Splits a gross escrow amount into admin commission and helper payout without rounding drift.
export function splitEscrowAmount(amount, commissionPercent) {
  const total = roundMoney(amount);
  const pct = roundMoney(commissionPercent);
  const commissionAmount = roundMoney((total * pct) / 100);
  return { total, commissionPercent: pct, commissionAmount, helperAmount: roundMoney(total - commissionAmount) };
}

// Reads the active commission percent from st_settings, falling back to ST_COMMISSION_PERCENT.
export async function getActiveCommission(session = null, SettingsModel = StSettings) {
  const doc = await SettingsModel.findOne({ key: "default" }, null, session ? { session } : {});
  if (doc && Number.isFinite(doc.commissionPercent)) {
    return { commissionPercent: roundMoney(doc.commissionPercent), source: "settings", updatedAt: doc.updatedAt, updatedBy: doc.updatedBy };
  }
  return { commissionPercent: defaultCommissionPercent(), source: "env", updatedAt: null, updatedBy: null };
}

// Runs work inside a MongoDB transaction session so all balance and ledger writes commit together.
export async function runInTransaction(work, startSession = () => mongoose.startSession()) {
  const session = await startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

// Ensures a user has a Study wallet document inside the active transaction session.
export async function ensureWallet(userId, session = null, WalletModel = StWallet) {
  const options = { upsert: true, returnDocument: "after", setDefaultsOnInsert: true };
  if (session) options.session = session;
  return WalletModel.findOneAndUpdate(
    { user: userId },
    { $setOnInsert: { user: userId, earnedBalance: 0, escrowBalance: 0 } },
    options
  );
}

// Creates a single append-only StTransaction record inside the active transaction session.
export async function writeLedgerEntry(entry, session, TransactionModel = StTransaction) {
  const options = session ? { session } : {};
  await TransactionModel.create([entry], options);
}

// Atomically credits the seeker's held escrowBalance and records a "hold" ledger entry.
export async function holdEscrowFunds({ seekerId, topicId, escrowId, amount, note }, session, deps = {}) {
  const WalletModel = deps.WalletModel || StWallet;
  const TransactionModel = deps.TransactionModel || StTransaction;
  const total = roundMoney(amount);
  if (!(total > 0)) {
    const err = new Error("Escrow hold amount must be greater than 0");
    err.statusCode = 400;
    throw err;
  }

  await ensureWallet(seekerId, session, WalletModel);
  await WalletModel.findOneAndUpdate(
    { user: seekerId },
    { $inc: { escrowBalance: total } },
    { returnDocument: "after", session }
  );
  await writeLedgerEntry(
    { user: seekerId, topic: topicId, escrow: escrowId, type: "hold", amount: total, direction: "credit", note: note || "SSLCOMMERZ escrow hold" },
    session,
    TransactionModel
  );
  return { held: total };
}

// Records the debit/credit release entries and optional commission entry in the ledger.
async function writeReleaseEntries({ seekerId, helperId, topicId, escrowId, split, note }, session, TransactionModel) {
  const reason = note || "Delivery confirmed";
  await writeLedgerEntry(
    { user: seekerId, topic: topicId, escrow: escrowId, type: "release", amount: split.total, direction: "debit", note: `${reason} (escrow released)` },
    session,
    TransactionModel
  );
  await writeLedgerEntry(
    { user: helperId, topic: topicId, escrow: escrowId, type: "release", amount: split.helperAmount, direction: "credit", note: `${reason} (after ${split.commissionPercent}% commission)` },
    session,
    TransactionModel
  );
  if (split.commissionAmount > 0) {
    await writeLedgerEntry(
      { user: helperId, topic: topicId, escrow: escrowId, type: "commission", amount: split.commissionAmount, direction: "debit", note: `Platform commission (${split.commissionPercent}% of ৳${split.total})` },
      session,
      TransactionModel
    );
  }
}

// Atomically moves held escrow from seeker to helper earnedBalance minus commission and logs ledger entries.
export async function releaseEscrowFunds({ seekerId, helperId, topicId, escrowId, amount, commissionPercent, note }, session, deps = {}) {
  const WalletModel = deps.WalletModel || StWallet;
  const TransactionModel = deps.TransactionModel || StTransaction;
  const split = splitEscrowAmount(amount, commissionPercent);

  const debited = await WalletModel.findOneAndUpdate(
    { user: seekerId, escrowBalance: { $gte: split.total } },
    { $inc: { escrowBalance: -split.total } },
    { returnDocument: "after", session }
  );
  if (!debited) {
    const err = new Error("Insufficient held escrow balance to release funds");
    err.statusCode = 409;
    throw err;
  }

  await ensureWallet(helperId, session, WalletModel);
  await WalletModel.findOneAndUpdate(
    { user: helperId },
    { $inc: { earnedBalance: split.helperAmount } },
    { returnDocument: "after", session }
  );
  await writeReleaseEntries({ seekerId, helperId, topicId, escrowId, split, note }, session, TransactionModel);
  return split;
}
// ===== FEATURE: Study Section atomic ledger helper (NFN 2) - END =====
