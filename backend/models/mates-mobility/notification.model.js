// This model stores in-app notifications for Mates & Mobility events and meetup reminders.
// ===== FEATURE: MM in-app notifications - START =====
import mongoose from "mongoose";

const mmNotificationSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    type: {
      type: String,
      enum: ["join_request", "accepted", "declined", "chat", "completed", "reminder", "moderation"],
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    message: { type: String, required: true, trim: true, maxlength: 300 },
    postId: { type: mongoose.Schema.Types.ObjectId, ref: "MmPost", default: null },
    read: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

export const MmNotification = mongoose.model("MmNotification", mmNotificationSchema, "mm_notifications");
// ===== FEATURE: MM in-app notifications - END =====
