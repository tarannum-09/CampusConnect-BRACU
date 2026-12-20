// A 1-5 star review a buyer leaves after a Completed order; one review per order (bz_reviews).
import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    business: { type: mongoose.Schema.Types.ObjectId, ref: "BzBusiness", required: true, index: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: "BzOrder", required: true, unique: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, maxlength: 1000, default: "" },
  },
  { timestamps: true }
);

export const BzReview = mongoose.models.BzReview || mongoose.model("BzReview", reviewSchema, "bz_reviews");

export default BzReview;
