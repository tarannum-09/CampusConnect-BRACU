// This model stores Mates & Mobility student preferences, contact info, and rating stats.
// ===== FEATURE: MM user profile - START =====
import mongoose from "mongoose";

const mmProfileSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, default: "", trim: true },
    studentId: { type: String, default: "", trim: true },
    gender: { type: String, enum: ["Any", "Male", "Female"], default: "Any" },
    department: { type: String, default: "", trim: true },
    preferredArea: { type: String, default: "BRACU Merul Badda", trim: true },
    maxBudget: { type: Number, default: 500, min: 0 },
    preferredTime: { type: String, default: "", trim: true },
    habits: {
      smoking: { type: String, enum: ["Any", "Non-smoker", "Smoker"], default: "Non-smoker" },
      sleepSchedule: { type: String, enum: ["Flexible", "Early bird", "Night owl"], default: "Flexible" },
      cleanliness: { type: String, enum: ["Moderate", "Very tidy", "Relaxed"], default: "Moderate" },
    },
    contactPhone: { type: String, default: "", trim: true },
    contactNote: { type: String, default: "", trim: true },
    avgRating: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const MmProfile = mongoose.model("MmProfile", mmProfileSchema, "mm_profiles");
// ===== FEATURE: MM user profile - END =====
