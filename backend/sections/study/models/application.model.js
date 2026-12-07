// This model stores helper applications for paid Study topics in st_applications.
// ===== FEATURE: Study Section application schema - START =====
import mongoose from "mongoose";

const applicationSchema = new mongoose.Schema(
  {
    topic: { type: mongoose.Schema.Types.ObjectId, ref: "StTopic", required: true },
    helper: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    message: { type: String, required: true, trim: true, maxlength: 500 },
    status: { type: String, enum: ["Pending", "Selected", "Declined"], default: "Pending" },
  },
  { timestamps: true }
);

applicationSchema.index({ topic: 1, helper: 1 }, { unique: true });

export const StApplication = mongoose.model("StApplication", applicationSchema, "st_applications");
// ===== FEATURE: Study Section application schema - END =====
