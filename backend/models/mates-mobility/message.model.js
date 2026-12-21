// This model stores private match group chat messages for a Mates & Mobility post.
// ===== FEATURE: MM private match chat - START =====
import mongoose from "mongoose";

const mmMessageSchema = new mongoose.Schema(
  {
    postId: { type: mongoose.Schema.Types.ObjectId, ref: "MmPost", required: true, index: true },
    senderId: { type: String, required: true },
    senderName: { type: String, required: true, trim: true },
    text: { type: String, required: true, trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

export const MmMessage = mongoose.model("MmMessage", mmMessageSchema, "mm_messages");
// ===== FEATURE: MM private match chat - END =====
