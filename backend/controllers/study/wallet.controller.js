// This controller serves Study Section wallet balances, ledger history, admin commission settings, and admin sales.
import { StEscrow } from "../../models/study/escrow.model.js";
import { StSettings } from "../../models/study/settings.model.js";
import { StTransaction } from "../../models/study/transaction.model.js";
import { autoConfirmHours, ensureWallet, getActiveCommission, roundMoney } from "../../utils/study/ledger.js";

const ESCROW_STATUS_LABELS = {
  pending: "Pending",
  funded: "Transaction held",
  released: "Transaction completed",
  refunded: "Refunded",
  failed: "Failed",
  cancelled: "Cancelled",
};

const SALES_STATUS_ALIASES = {
  held: "funded",
  funded: "funded",
  completed: "released",
  released: "released",
  refunded: "refunded",
  pending: "pending",
  failed: "failed",
  cancelled: "cancelled",
};

// Checks whether the caller is CampusConnect admin or Study Section admin.
export function isStudyOrCampusAdmin(user) {
  return (
    user?.role === "campus_admin" ||
    (user?.role === "admin" && user?.section === "study")
  );
}

// Summarizes Study escrow rows into held, completed, commission, payout, and refunded totals.
export function summarizeStudyEscrows(escrows = []) {
  const summary = {
    heldCount: 0,
    heldAmount: 0,
    completedCount: 0,
    completedAmount: 0,
    commissionAmount: 0,
    helperAmount: 0,
    refundedCount: 0,
    refundedAmount: 0,
  };

  for (const row of escrows) {
    const amount = roundMoney(row.amount || 0);
    const commission = roundMoney(row.commissionAmount || 0);
    const helper = roundMoney(row.helperAmount || 0);
    const helperGross = roundMoney(helper + commission);
    const refundShare = roundMoney(Math.max(0, amount - helperGross));

    if (row.paymentStatus === "funded") {
      summary.heldCount += 1;
      summary.heldAmount += amount;
    } else if (row.paymentStatus === "released") {
      summary.completedCount += 1;
      summary.commissionAmount += commission;
      summary.helperAmount += helper;
      if (helperGross > 0 && refundShare > 0) {
        summary.completedAmount += helperGross;
        summary.refundedCount += 1;
        summary.refundedAmount += refundShare;
      } else {
        summary.completedAmount += amount;
      }
    } else if (row.paymentStatus === "refunded") {
      summary.refundedCount += 1;
      if (helperGross > 0) {
        summary.refundedAmount += refundShare;
        summary.completedCount += 1;
        summary.completedAmount += helperGross;
        summary.commissionAmount += commission;
        summary.helperAmount += helper;
      } else {
        summary.refundedAmount += amount;
      }
    }
  }

  return {
    ...summary,
    heldAmount: roundMoney(summary.heldAmount),
    completedAmount: roundMoney(summary.completedAmount),
    commissionAmount: roundMoney(summary.commissionAmount),
    helperAmount: roundMoney(summary.helperAmount),
    refundedAmount: roundMoney(summary.refundedAmount),
  };
}

// Validates an admin-submitted commission percentage (0 to 100).
export function validateCommissionPercent(value) {
  const parsed = Number(value);
  if (value === undefined || value === null || value === "" || !Number.isFinite(parsed)) {
    return { error: "Commission percentage must be a valid number" };
  }
  if (parsed < 0 || parsed > 100) {
    return { error: "Commission percentage must be between 0 and 100" };
  }
  return { value: roundMoney(parsed) };
}

// ===== FEATURE: Study Section wallet ledger and commission settings (FN 3.4) - START =====
// GET /api/study/wallet - returns current user's earned balance, held escrow balance, and linked transactions.
export async function getMyWallet(req, res) {
  const [wallet, commission, transactions] = await Promise.all([
    ensureWallet(req.user.id),
    getActiveCommission(),
    StTransaction.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(100)
      .populate("topic", "title course status agreedPrice")
      .populate("escrow", "tranId paymentStatus amount commissionPercent commissionAmount helperAmount"),
  ]);

  res.json({
    wallet: {
      earnedBalance: roundMoney(wallet.earnedBalance),
      escrowBalance: roundMoney(wallet.escrowBalance),
      updatedAt: wallet.updatedAt,
    },
    commissionPercent: commission.commissionPercent,
    autoConfirmHours: autoConfirmHours(),
    transactions,
  });
}

// GET /api/study/admin/commission - returns active Study Section commission percentage for admins.
export async function getCommission(req, res) {
  if (!isStudyOrCampusAdmin(req.user)) {
    return res.status(403).json({ message: "Only admins can view commission settings" });
  }
  const commission = await getActiveCommission();
  res.json(commission);
}

// PUT /api/study/admin/commission - updates the Study Section commission percentage in st_settings.
export async function updateCommission(req, res) {
  if (!isStudyOrCampusAdmin(req.user)) {
    return res.status(403).json({ message: "Only admins can update commission settings" });
  }
  const { error, value } = validateCommissionPercent(req.body?.commissionPercent);
  if (error) return res.status(400).json({ message: error });

  const settings = await StSettings.findOneAndUpdate(
    { key: "default" },
    { $set: { commissionPercent: value, updatedBy: req.user.id } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  );
  res.json({
    message: `Commission updated to ${settings.commissionPercent}%`,
    commissionPercent: settings.commissionPercent,
    updatedAt: settings.updatedAt,
    updatedBy: settings.updatedBy,
    source: "settings",
  });
}

// GET /api/study/admin/sales - returns Study escrow totals (held & completed) and transactions for admins.
export async function getAdminSales(req, res) {
  if (!isStudyOrCampusAdmin(req.user)) {
    return res.status(403).json({ message: "Only admins can view Study sales" });
  }

  const requestedStatus = String(req.query?.status || "").trim().toLowerCase();
  const mappedStatus = requestedStatus ? SALES_STATUS_ALIASES[requestedStatus] : "";
  if (requestedStatus && !mappedStatus) {
    return res.status(400).json({ message: "Invalid sales status filter" });
  }

  const allEscrows = await StEscrow.find()
    .sort({ updatedAt: -1, createdAt: -1 })
    .populate("topic", "title course status agreedPrice")
    .populate("seeker", "name email")
    .populate("helper", "name email")
    .lean();

  const summary = summarizeStudyEscrows(allEscrows);
  const filtered = mappedStatus
    ? allEscrows.filter((row) => row.paymentStatus === mappedStatus)
    : allEscrows;

  const transactions = filtered.map((row) => {
    const settled = row.paymentStatus === "released" || row.paymentStatus === "refunded";
    const helperGross = roundMoney(Number(row.helperAmount || 0) + Number(row.commissionAmount || 0));
    const refundAmount = settled ? roundMoney(Math.max(0, Number(row.amount || 0) - helperGross)) : 0;
    return {
      ...row,
      refundAmount,
      statusLabel: ESCROW_STATUS_LABELS[row.paymentStatus] || row.paymentStatus,
    };
  });

  res.json({ summary, transactions });
}
// ===== FEATURE: Study Section wallet ledger and commission settings (FN 3.4) - END =====
