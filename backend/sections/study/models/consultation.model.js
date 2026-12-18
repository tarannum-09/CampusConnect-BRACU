// This model stores private Study Section consultation requests in st_consultations.
// ===== FEATURE: Study Section consultation schema (FN 4.1) - START =====
import mongoose from "mongoose";

const consultationSchema = new mongoose.Schema(
  {
    seeker: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    helper: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    topic: { type: mongoose.Schema.Types.ObjectId, ref: "StTopic", default: null },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    status: { type: String, enum: ["Pending", "Accepted", "Declined", "Closed"], default: "Pending" },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

consultationSchema.index({ seeker: 1, createdAt: -1 });
consultationSchema.index({ helper: 1, status: 1, createdAt: -1 });

export const StConsultation = mongoose.model("StConsultation", consultationSchema, "st_consultations");
// ===== FEATURE: Study Section consultation schema (FN 4.1) - END =====
