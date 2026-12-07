import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    business: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BzBusiness",
      required: true,
      index: true,
    },

    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BzProduct",
      default: null,
    },

    order: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      unique: true,
    },

    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: Number.isInteger,
    },

    comment: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
  },
  { timestamps: true }
);

reviewSchema.index({ business: 1, createdAt: -1 });

const BzReview =
  mongoose.models.BzReview ||
  mongoose.model("BzReview", reviewSchema, "bz_reviews");

export { BzReview };
export default BzReview;