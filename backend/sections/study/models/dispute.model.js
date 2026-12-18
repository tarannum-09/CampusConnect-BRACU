// This model stores Study Section escrow disputes and admin resolutions in st_disputes.
// ===== FEATURE: Study Section dispute schema (FN 3.5) - START =====
import mongoose from "mongoose";

const disputeSchema = new mongoose.Schema(
  {
    topic: { type: mongoose.Schema.Types.ObjectId, ref: "StTopic", required: true },
    escrow: { type: mongoose.Schema.Types.ObjectId, ref: "StEscrow", required: true },
    raisedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    againstUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    reason: { type: String, required: true, trim: true, maxlength: 1000 },
    evidence: { type: String, default: "", trim: true, maxlength: 2000 },
    status: { type: String, enum: ["Open", "Resolved"], default: "Open" },
    resolution: { type: String, enum: ["full_refund", "partial_split", "release", null], default: null },
    seekerPercent: { type: Number, min: 0, max: 100, default: 0 },
    helperPercent: { type: Number, min: 0, max: 100, default: 0 },
    adminNote: { type: String, default: "", trim: true, maxlength: 1000 },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

disputeSchema.index(
  { topic: 1 },
  { unique: true, partialFilterExpression: { status: "Open" }, name: "StOpenDisputePerTopic" }
);
disputeSchema.index({ status: 1, createdAt: -1 });

export const StDispute = mongoose.model("StDispute", disputeSchema, "st_disputes");
// ===== FEATURE: Study Section dispute schema (FN 3.5) - END =====
