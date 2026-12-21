// This model stores Study Section SSLCOMMERZ escrow funding records in st_escrows.
// ===== FEATURE: Study Section escrow schema - START =====
import mongoose from "mongoose";

const escrowSchema = new mongoose.Schema(
  {
    topic: { type: mongoose.Schema.Types.ObjectId, ref: "StTopic", required: true },
    seeker: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    helper: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    amount: { type: Number, required: true, min: 1 },
    tranId: { type: String, required: true, unique: true },
    valId: { type: String, default: null },
    paymentStatus: { type: String, enum: ["pending", "funded", "released", "refunded", "failed", "cancelled"], default: "pending" },
    fundedAt: { type: Date, default: null },
    releasedAt: { type: Date, default: null },
    commissionPercent: { type: Number, min: 0, max: 100, default: 0 },
    commissionAmount: { type: Number, min: 0, default: 0 },
    helperAmount: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true }
);

escrowSchema.index({ topic: 1, paymentStatus: 1 });

export const StEscrow = mongoose.model("StEscrow", escrowSchema, "st_escrows");
// ===== FEATURE: Study Section escrow schema - END =====
