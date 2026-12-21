// This controller serves Study Section wallet balances, ledger history, and admin commission settings.
import { StSettings } from "../../models/study/settings.model.js";
import { StTransaction } from "../../models/study/transaction.model.js";
import { autoConfirmHours, ensureWallet, getActiveCommission, roundMoney } from "../../utils/study/ledger.js";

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
  if (!["admin", "campus_admin"].includes(req.user?.role)) {
    return res.status(403).json({ message: "Only admins can view commission settings" });
  }
  const commission = await getActiveCommission();
  res.json(commission);
}

// PUT /api/study/admin/commission - updates the Study Section commission percentage in st_settings.
export async function updateCommission(req, res) {
  if (!["admin", "campus_admin"].includes(req.user?.role)) {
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
// ===== FEATURE: Study Section wallet ledger and commission settings (FN 3.4) - END =====
