// This model stores in-app Study Section notifications for each user in st_notifications.
// ===== FEATURE: Study Section notification schema (FN 4.3) - START =====
import mongoose from "mongoose";
import { NOTIFICATION_TYPES } from "../../config/study/constants.js";

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    message: { type: String, default: "", trim: true, maxlength: 600 },
    link: { type: String, default: "#/", trim: true },
    read: { type: Boolean, default: false },
    reminderKey: { type: String, default: undefined },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, read: 1 });
notificationSchema.index(
  { user: 1, reminderKey: 1 },
  { unique: true, partialFilterExpression: { reminderKey: { $type: "string" } }, name: "StUniqueUserReminderKey" }
);

export const StNotification = mongoose.model("StNotification", notificationSchema, "st_notifications");
// ===== FEATURE: Study Section notification schema (FN 4.3) - END =====
