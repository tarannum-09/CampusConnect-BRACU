// This model stores mutual post-completion ratings in the st_ratings collection.
// ===== FEATURE: Study Section rating schema - START =====
import mongoose from "mongoose";
import { RATING_TAGS } from "../../config/study/constants.js";

const ratingSchema = new mongoose.Schema(
  {
    topic: { type: mongoose.Schema.Types.ObjectId, ref: "StTopic", required: true },
    rater: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    ratee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    tags: [{ type: String, enum: RATING_TAGS }],
    comment: { type: String, trim: true, maxlength: 500, default: "" },
  },
  { timestamps: true }
);

ratingSchema.index({ topic: 1, rater: 1 }, { unique: true });

export const StRating = mongoose.model("StRating", ratingSchema, "st_ratings");
// ===== FEATURE: Study Section rating schema - END =====
