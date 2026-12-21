// This model stores curated Study Section notes and past questions in st_resources.
// ===== FEATURE: Study Section curated resource schema - START =====
import mongoose from "mongoose";
import { RESOURCE_TYPES } from "../../config/study/constants.js";

const resourceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    course: { type: String, required: true, uppercase: true, trim: true },
    resourceType: { type: String, enum: RESOURCE_TYPES, default: "Notes" },
    semester: { type: String, default: "", trim: true, maxlength: 40 },
    description: { type: String, default: "", trim: true, maxlength: 300 },
    url: { type: String, required: true, trim: true },
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

resourceSchema.index({ course: 1, resourceType: 1, createdAt: -1 });

export const StResource = mongoose.model("StResource", resourceSchema, "st_resources");
// ===== FEATURE: Study Section curated resource schema - END =====
