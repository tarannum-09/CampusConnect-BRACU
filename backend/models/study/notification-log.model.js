// This model logs every Study Section in-app and SMS delivery attempt in st_notification_logs.
// ===== FEATURE: Study Section notification delivery log schema (FN 4.3) - START =====
import mongoose from "mongoose";
import { NOTIFICATION_CHANNELS, NOTIFICATION_STATUSES } from "../../config/study/constants.js";

const notificationLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    notification: { type: mongoose.Schema.Types.ObjectId, ref: "StNotification", default: null },
    channel: { type: String, enum: NOTIFICATION_CHANNELS, required: true },
    recipient: { type: String, default: "", trim: true },
    status: { type: String, enum: NOTIFICATION_STATUSES, required: true },
    providerMessage: { type: String, default: "", trim: true, maxlength: 400 },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

notificationLogSchema.index({ user: 1, createdAt: -1 });

export const StNotificationLog = mongoose.model("StNotificationLog", notificationLogSchema, "st_notification_logs");
// ===== FEATURE: Study Section notification delivery log schema (FN 4.3) - END =====
