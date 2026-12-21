// Business profile created by a verified user and reviewed by an admin (collection bz_businesses).
import mongoose from "mongoose";
import { BUSINESS_STATUSES } from "../../config/business/constants.js";

const contactSchema = new mongoose.Schema(
  {
    phone: { type: String, trim: true, default: "", maxlength: 30 },
    email: { type: String, trim: true, lowercase: true, default: "", maxlength: 120 },
    address: { type: String, trim: true, default: "", maxlength: 300 },
    website: { type: String, trim: true, default: "", maxlength: 300 },
  },
  { _id: false }
);

const businessSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    businessName: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, trim: true, default: "", maxlength: 2000 },
    contact: { type: contactSchema, default: () => ({}) },
    operatingHours: { type: String, trim: true, default: "", maxlength: 160 },
    logo: { type: String, default: "" }, // image link or data URL

    // Admin approval (Module 1, feature 3)
    status: { type: String, enum: BUSINESS_STATUSES, default: "pending", index: true },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    reviewedAt: { type: Date, default: null },
    rejectionReason: { type: String, trim: true, default: "" },

    // Kept up to date whenever a buyer submits a review (Module 2, feature 3)
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

businessSchema.index({ status: 1, category: 1, createdAt: -1 });

export const BzBusiness =
  mongoose.models.BzBusiness || mongoose.model("BzBusiness", businessSchema, "bz_businesses");

export default BzBusiness;
