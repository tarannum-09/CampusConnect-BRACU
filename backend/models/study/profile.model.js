// This model stores Study Section profile stats, reputation, badges, and bookmarks per user.
// ===== FEATURE: Study Section user profile schema - START =====
import mongoose from "mongoose";

const profileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    department: { type: String, default: "CSE", trim: true },
    phone: { type: String, default: "", trim: true },
    notificationPrefs: {
      inApp: { type: Boolean, default: true },
      sms: { type: Boolean, default: false },
    },
    reputation: { type: Number, default: 0 },
    badges: [{ type: String }],
    bookmarks: [{ type: mongoose.Schema.Types.ObjectId, ref: "StTopic" }],
    stats: {
      acceptedAnswers: { type: Number, default: 0 },
      completedRequests: { type: Number, default: 0 },
      lostDisputes: { type: Number, default: 0 },
      ratingTotal: { type: Number, default: 0 },
      ratingCount: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

export const StProfile = mongoose.model("StProfile", profileSchema, "st_profiles");
// ===== FEATURE: Study Section user profile schema - END =====
