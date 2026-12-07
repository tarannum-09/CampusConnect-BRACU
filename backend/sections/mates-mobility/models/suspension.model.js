// This model tracks users suspended from Mates & Mobility after admin review.
// ===== FEATURE: MM account suspensions - START =====
import mongoose from "mongoose";

const mmSuspensionSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    userName: { type: String, default: "", trim: true },
    reason: { type: String, default: "", trim: true, maxlength: 300 },
    active: { type: Boolean, default: true },
    suspendedBy: { type: String, default: "" },
  },
  { timestamps: true }
);

export const MmSuspension = mongoose.model("MmSuspension", mmSuspensionSchema, "mm_suspensions");
// ===== FEATURE: MM account suspensions - END =====
