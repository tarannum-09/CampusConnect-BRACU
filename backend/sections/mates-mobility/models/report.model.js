// This model stores safety reports against Mates & Mobility posts or users.
// ===== FEATURE: MM safety reports - START =====
import mongoose from "mongoose";

const mmReportSchema = new mongoose.Schema(
  {
    reporterId: { type: String, required: true, index: true },
    reporterName: { type: String, required: true, trim: true },
    targetType: { type: String, enum: ["post", "user"], required: true },
    targetPostId: { type: mongoose.Schema.Types.ObjectId, ref: "MmPost", default: null },
    targetUserId: { type: String, default: "" },
    targetLabel: { type: String, default: "", trim: true },
    reason: { type: String, required: true, trim: true, maxlength: 120 },
    details: { type: String, default: "", trim: true, maxlength: 400 },
    status: {
      type: String,
      enum: ["Pending", "Dismissed", "Post Removed", "User Suspended"],
      default: "Pending",
      index: true,
    },
    resolutionNote: { type: String, default: "", trim: true, maxlength: 300 },
    reviewedBy: { type: String, default: "" },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const MmReport = mongoose.model("MmReport", mmReportSchema, "mm_reports");
// ===== FEATURE: MM safety reports - END =====
