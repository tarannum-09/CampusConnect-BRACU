// This model stores helper price quotes for Paid Study topics in the st_quotes collection.
// ===== FEATURE: Study Section quote schema - START =====
import mongoose from "mongoose";
import { QUOTE_STATUSES } from "../../config/study/constants.js";

const quoteSchema = new mongoose.Schema(
  {
    topic: { type: mongoose.Schema.Types.ObjectId, ref: "StTopic", required: true },
    helper: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    price: { type: Number, required: true, min: 1 },
    message: { type: String, required: true, trim: true, maxlength: 500 },
    status: { type: String, enum: QUOTE_STATUSES, default: "Pending" },
  },
  { timestamps: true }
);

quoteSchema.index({ topic: 1, helper: 1 }, { unique: true });

export const StQuote = mongoose.model("StQuote", quoteSchema, "st_quotes");
// ===== FEATURE: Study Section quote schema - END =====
