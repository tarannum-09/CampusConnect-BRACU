// This model stores 1-5 star ratings between matched participants after meetup completion.
// ===== FEATURE: MM participant ratings - START =====
import mongoose from "mongoose";

const mmRatingSchema = new mongoose.Schema(
  {
    postId: { type: mongoose.Schema.Types.ObjectId, ref: "MmPost", required: true, index: true },
    raterId: { type: String, required: true },
    raterName: { type: String, required: true, trim: true },
    rateeId: { type: String, required: true, index: true },
    rateeName: { type: String, required: true, trim: true },
    stars: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: "", trim: true, maxlength: 300 },
  },
  { timestamps: true }
);

mmRatingSchema.index({ postId: 1, raterId: 1, rateeId: 1 }, { unique: true, name: "mm_rating_unique" });

export const MmRating = mongoose.model("MmRating", mmRatingSchema, "mm_ratings");
// ===== FEATURE: MM participant ratings - END =====
