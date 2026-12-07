import mongoose from "mongoose";

const businessSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    businessName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },

    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },

    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: 2000,
    },

    contact: {
      phone: { type: String, trim: true, default: "" },
      email: {
        type: String,
        trim: true,
        lowercase: true,
        default: "",
      },
      address: { type: String, trim: true, default: "" },
      website: { type: String, trim: true, default: "" },
    },

    operatingHours: {
      type: String,
      trim: true,
      default: "",
      maxlength: 160,
    },

    address: {
      type: String,
      trim: true,
      default: "",
      maxlength: 300,
    },

    website: {
      type: String,
      trim: true,
      default: "",
      maxlength: 300,
    },

    logo: {
      type: String,
      default: "",
    },

    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },

    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    reviewedAt: {
      type: Date,
      default: null,
    },

    rejectionReason: {
      type: String,
      trim: true,
      default: "",
    },

    // Module 2: Business ratings
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },

    ratingCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

businessSchema.index({
  status: 1,
  category: 1,
  createdAt: -1,
});

const BzBusiness =
  mongoose.models.BzBusiness ||
  mongoose.model("BzBusiness", businessSchema);

export { BzBusiness };
export default BzBusiness;