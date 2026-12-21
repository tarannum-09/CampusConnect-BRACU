// This model stores 1-to-1 Study Section consultation chat messages in st_messages.
// ===== FEATURE: Study Section consultation message schema (FN 4.1) - START =====
import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    consultation: { type: mongoose.Schema.Types.ObjectId, ref: "StConsultation", required: true, immutable: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
    body: { type: String, required: true, trim: true, maxlength: 2000, immutable: true },
    createdAt: { type: Date, default: Date.now, immutable: true },
  },
  { timestamps: false, versionKey: false }
);

messageSchema.index({ consultation: 1, createdAt: 1 });

export const StMessage = mongoose.model("StMessage", messageSchema, "st_messages");
// ===== FEATURE: Study Section consultation message schema (FN 4.1) - END =====
