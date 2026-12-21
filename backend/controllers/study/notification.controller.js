// This controller handles Study Section notifications, read states, preferences, and delivery logs.
import { NOTIFICATION_TYPES } from "../../config/study/constants.js";
import { StNotificationLog } from "../../models/study/notification-log.model.js";
import { StNotification } from "../../models/study/notification.model.js";
import { StProfile } from "../../models/study/profile.model.js";
import { getSmsConfig, readPrefs } from "../../utils/study/notify.js";
import { getOrCreateProfile } from "../../utils/study/profile.js";
import { syncUpcomingSessionReminders } from "../../utils/study/reminders.js";

// Validates channel toggle booleans and optional mobile phone number for SMS alerts.
export function validatePreferencesInput(body = {}) {
  if (typeof body.inApp !== "boolean" || typeof body.sms !== "boolean") {
    return { error: "inApp and sms must be true or false" };
  }
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  if (phone && !/^\+?\d{8,15}$/.test(phone.replace(/[\s-]/g, ""))) {
    return { error: "Enter a valid phone number (8-15 digits, optional leading +)" };
  }
  if (body.sms && !phone) {
    return { error: "Add a phone number before enabling SMS notifications" };
  }
  return { data: { inApp: body.inApp, sms: body.sms, phone: phone.replace(/[\s-]/g, "") } };
}

// ===== FEATURE: Study Section notification routes & delivery log (FN 4.3) - START =====
// GET /api/study/notifications - syncs session reminders and lists the user's notifications.
export async function listNotifications(req, res) {
  await syncUpcomingSessionReminders(req.user.id).catch(() => {});
  const filter = { user: req.user.id };
  if (req.query?.unread === "true") filter.read = false;
  if (NOTIFICATION_TYPES.includes(req.query?.type)) filter.type = req.query.type;
  const limit = Math.min(100, Math.max(1, Number(req.query?.limit) || 50));

  const [notifications, unreadCount, total] = await Promise.all([
    StNotification.find(filter).sort({ createdAt: -1 }).limit(limit),
    StNotification.countDocuments({ user: req.user.id, read: false }),
    StNotification.countDocuments(filter),
  ]);
  res.json({ notifications, unreadCount, total });
}

// PATCH /api/study/notifications/:id/read - marks one notification belonging to the user as read.
export async function markNotificationRead(req, res) {
  const updated = await StNotification.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    { $set: { read: true } },
    { returnDocument: "after" }
  );
  if (!updated) return res.status(404).json({ message: "Notification not found" });
  const unreadCount = await StNotification.countDocuments({ user: req.user.id, read: false });
  res.json({ message: "Marked as read", notification: updated, unreadCount });
}

// PATCH /api/study/notifications/read-all - marks all unread notifications for the user as read.
export async function markAllNotificationsRead(req, res) {
  const result = await StNotification.updateMany(
    { user: req.user.id, read: false },
    { $set: { read: true } }
  );
  res.json({ message: "All notifications marked as read", updated: result.modifiedCount || 0, unreadCount: 0 });
}

// GET /api/study/notifications/preferences - returns current channel toggles and SMS config status.
export async function getPreferences(req, res) {
  const profile = await getOrCreateProfile(req.user.id);
  const prefs = readPrefs(profile);
  res.json({
    preferences: { inApp: prefs.inApp, sms: prefs.sms },
    phone: prefs.phone,
    smsConfigured: getSmsConfig().configured,
  });
}

// PUT /api/study/notifications/preferences - saves channel toggles and optional SMS phone number.
export async function updatePreferences(req, res) {
  const { error, data } = validatePreferencesInput(req.body);
  if (error) return res.status(400).json({ message: error });
  await getOrCreateProfile(req.user.id);
  await StProfile.updateOne(
    { user: req.user.id },
    { $set: { "notificationPrefs.inApp": data.inApp, "notificationPrefs.sms": data.sms, phone: data.phone } }
  );
  res.json({
    message: "Notification preferences saved",
    preferences: { inApp: data.inApp, sms: data.sms },
    phone: data.phone,
    smsConfigured: getSmsConfig().configured,
  });
}

// GET /api/study/notifications/logs - lists delivery log rows for the user (or all for admins).
export async function listNotificationLogs(req, res) {
  const isAdmin = ["admin", "campus_admin"].includes(req.user?.role);
  const showAll = isAdmin && req.query?.scope === "all";
  const filter = showAll ? {} : { user: req.user.id };
  if (["in_app", "sms"].includes(req.query?.channel)) filter.channel = req.query.channel;
  const limit = Math.min(100, Math.max(1, Number(req.query?.limit) || 50));

  const logs = await StNotificationLog.find(filter)
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate("notification", "type title read");
  res.json({ total: logs.length, logs });
}
// ===== FEATURE: Study Section notification routes & delivery log (FN 4.3) - END =====
