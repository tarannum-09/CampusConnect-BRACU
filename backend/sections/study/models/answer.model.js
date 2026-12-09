// This model stores Study Section answers (text, code, files, links) in st_answers.
// ===== FEATURE: Study Section answer schema - START =====
import mongoose from "mongoose";

const fileSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const answerSchema = new mongoose.Schema(
  {
    topic: { type: mongoose.Schema.Types.ObjectId, ref: "StTopic", required: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    body: { type: String, required: true, trim: true },
    code: { type: String, default: "" },
    files: [fileSchema],
    links: [{ type: String, trim: true }],
    upvotes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    upvoteCount: { type: Number, default: 0 },
    isBest: { type: Boolean, default: false },
  },
  { timestamps: true }
);

answerSchema.index({ topic: 1, upvoteCount: -1 });

export const StAnswer = mongoose.model("StAnswer", answerSchema, "st_answers");
// ===== FEATURE: Study Section answer schema - END =====
