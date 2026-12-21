// This model stores the append-only Study Section transaction ledger in st_transactions.
// ===== FEATURE: Study Section transaction ledger schema - START =====
import mongoose from "mongoose";
import { TRANSACTION_TYPES } from "../../config/study/constants.js";

const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
    topic: { type: mongoose.Schema.Types.ObjectId, ref: "StTopic", default: null, immutable: true },
    escrow: { type: mongoose.Schema.Types.ObjectId, ref: "StEscrow", default: null, immutable: true },
    type: { type: String, enum: TRANSACTION_TYPES, required: true, immutable: true },
    amount: { type: Number, required: true, min: 0, immutable: true },
    direction: { type: String, enum: ["credit", "debit"], required: true, immutable: true },
    note: { type: String, default: "", trim: true, maxlength: 240, immutable: true },
    createdAt: { type: Date, default: Date.now, immutable: true },
  },
  { timestamps: false, versionKey: false }
);

transactionSchema.index({ user: 1, createdAt: -1 });
transactionSchema.index({ topic: 1, createdAt: -1 });

export const StTransaction = mongoose.model("StTransaction", transactionSchema, "st_transactions");
// ===== FEATURE: Study Section transaction ledger schema - END =====
