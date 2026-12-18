// This model stores each user's Study Section earned and escrow balances in st_wallets.
// ===== FEATURE: Study Section wallet schema - START =====
import mongoose from "mongoose";

const walletSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    earnedBalance: { type: Number, default: 0, min: 0 },
    escrowBalance: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

export const StWallet = mongoose.model("StWallet", walletSchema, "st_wallets");
// ===== FEATURE: Study Section wallet schema - END =====
