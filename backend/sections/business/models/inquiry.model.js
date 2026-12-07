import mongoose from "mongoose";

const replySchema = new mongoose.Schema({
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },

  senderRole: {
    type: String,
    enum: ["customer", "owner"],
    required: true,
  },

  message: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2000,
  },

  sentAt: {
    type: Date,
    default: Date.now,
  },
});

const inquirySchema = new mongoose.Schema(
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

    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    subject: {
      type: String,
      trim: true,
      maxlength: 150,
      default: "Product inquiry",
    },

    messages: {
      type: [replySchema],
      default: [],
    },

    status: {
      type: String,
      enum: ["open", "closed"],
      default: "open",
    },
  },
  { timestamps: true }
);

inquirySchema.index({ customer: 1, updatedAt: -1 });
inquirySchema.index({ owner: 1, updatedAt: -1 });

const BzInquiry =
  mongoose.models.BzInquiry ||
  mongoose.model("BzInquiry", inquirySchema, "bz_inquiries");

export { BzInquiry };
export default BzInquiry;