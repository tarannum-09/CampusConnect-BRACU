// This model stores Study Section topics in the st_topics collection.
// ===== FEATURE: Study Section topic schema - START =====
import mongoose from "mongoose";
import { ALL_STATUSES, CATEGORIES, REQUEST_TYPES, URGENCIES } from "../../config/study/constants.js";

const attachmentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    size: { type: String, default: "" },
  },
  { _id: false }
);

const topicSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true },
    course: { type: String, required: true, uppercase: true, trim: true },
    category: { type: String, enum: CATEGORIES, default: "Concept" },
    tags: [{ type: String, lowercase: true, trim: true }],
    urgency: { type: String, enum: URGENCIES, default: "No rush" },
    attachments: [attachmentSchema],
    anonymous: { type: Boolean, default: false },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    requestType: { type: String, enum: REQUEST_TYPES, default: "Unpaid" },
    budget: { type: Number, min: 0, default: 0 },
    minTrust: { type: Number, min: 0, max: 100, default: 0 },
    status: { type: String, enum: ALL_STATUSES, default: "Open" },
    acceptedQuote: { type: mongoose.Schema.Types.ObjectId, ref: "StQuote", default: null },
    agreedPrice: { type: Number, min: 0, default: 0 },
    selectedHelpers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    claimedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    claimedAt: { type: Date, default: null },
    bestAnswer: { type: mongoose.Schema.Types.ObjectId, ref: "StAnswer", default: null },
    deliveredAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    resolvedAt: { type: Date, default: null },
    answersCount: { type: Number, default: 0 },
    bookmarksCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

topicSchema.index(
  { title: "text", description: "text", tags: "text", course: "text" },
  { weights: { title: 10, tags: 6, course: 4, description: 1 }, name: "StTopicTextIndex" }
);
topicSchema.index({ status: 1, course: 1, createdAt: -1 });

export const StTopic = mongoose.model("StTopic", topicSchema, "st_topics");
// ===== FEATURE: Study Section topic schema - END =====
