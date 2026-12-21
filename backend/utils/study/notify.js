// This helper dispatches Study Section in-app and SMS notifications and logs every delivery attempt.
import { NOTIFICATION_TYPES } from "../../config/study/constants.js";
import { StNotificationLog } from "../../models/study/notification-log.model.js";
import { StNotification } from "../../models/study/notification.model.js";
import { StProfile } from "../../models/study/profile.model.js";

// ===== FEATURE: Study Section notifications and SMS delivery (FN 4.3 & NFN 11) - START =====
// Reads ST_SMS_* environment settings for the optional HTTP SMS gateway.
export function getSmsConfig(env = process.env) {
  const apiUrl = String(env.ST_SMS_API_URL || "").trim();
  const apiKey = String(env.ST_SMS_API_KEY || "").trim();
  const senderId = String(env.ST_SMS_SENDER_ID || "CampusConnect").trim();
  const configured = Boolean(apiUrl && apiKey);
  return { configured, apiUrl, apiKey, senderId };
}

// Normalizes a user's notification preferences and phone number with safe defaults.
export function readPrefs(profile) {
  const prefs = profile?.notificationPrefs || {};
  return {
    inApp: prefs.inApp !== false,
    sms: Boolean(prefs.sms),
    phone: typeof profile?.phone === "string" ? profile.phone.trim() : "",
  };
}

// Sends one SMS through the configured HTTP API using Node's built-in fetch.
export async function sendSmsMessage({ phone, text }, config, fetchImpl = fetch) {
  try {
    const res = await fetchImpl(config.apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.apiKey}` },
      body: JSON.stringify({ to: phone, sender: config.senderId, message: text }),
    });
    const detail = await res.text().catch(() => "");
    const summary = detail.trim().slice(0, 200);
    if (!res.ok) return { status: "failed", providerMessage: summary || `HTTP ${res.status}` };
    return { status: "sent", providerMessage: summary || `HTTP ${res.status} OK` };
  } catch (err) {
    return { status: "failed", providerMessage: String(err?.message || "SMS request failed").slice(0, 200) };
  }
}

// Writes one delivery log record into StNotificationLog.
async function writeLog(LogModel, entry) {
  return LogModel.create({
    user: entry.user,
    notification: entry.notification || null,
    channel: entry.channel,
    recipient: entry.recipient || "",
    status: entry.status,
    providerMessage: String(entry.providerMessage || "").slice(0, 400),
  });
}

// Creates the in-app StNotification record (deduplicating when reminderKey is set).
async function dispatchInApp({ userId, type, title, message, link, reminderKey }, prefs, models) {
  if (!prefs.inApp) {
    const log = await writeLog(models.LogModel, { user: userId, channel: "in_app", recipient: String(userId), status: "skipped_disabled", providerMessage: "In-app notifications disabled" });
    return { notification: null, log, deduplicated: false };
  }
  const doc = { user: userId, type, title: title.slice(0, 140), message: String(message || "").slice(0, 600), link: link || "#/", read: false };
  if (reminderKey) doc.reminderKey = reminderKey;
  let notification;
  try {
    notification = await models.NotificationModel.create(doc);
  } catch (err) {
    if (err?.code === 11000 && reminderKey) return { notification: null, log: null, deduplicated: true };
    throw err;
  }
  const log = await writeLog(models.LogModel, { user: userId, notification: notification._id, channel: "in_app", recipient: String(userId), status: "sent", providerMessage: "Stored in st_notifications" });
  return { notification, log, deduplicated: false };
}

// Dispatches an SMS notification when enabled, phone exists, and ST_SMS_* is configured.
async function dispatchSms({ userId, title, message, notificationId }, prefs, config, fetchImpl, LogModel) {
  const base = { user: userId, notification: notificationId || null, channel: "sms", recipient: prefs.phone };
  if (!prefs.sms) return writeLog(LogModel, { ...base, status: "skipped_disabled", providerMessage: "SMS notifications disabled" });
  if (!prefs.phone) return writeLog(LogModel, { ...base, status: "skipped_disabled", providerMessage: "No phone number saved" });
  if (!config.configured) return writeLog(LogModel, { ...base, status: "skipped_disabled", providerMessage: "ST_SMS_* credentials not configured" });
  const text = `${title}: ${message}`.trim().slice(0, 320);
  const result = await sendSmsMessage({ phone: prefs.phone, text }, config, fetchImpl);
  return writeLog(LogModel, { ...base, status: result.status, providerMessage: result.providerMessage });
}

// Dispatches an in-app and optional SMS notification and records both delivery logs.
export async function notify(payload = {}, deps = {}) {
  const { userId, type, title, message = "", link = "#/", reminderKey } = payload;
  if (!userId || !title || !NOTIFICATION_TYPES.includes(type)) return { skipped: true, notification: null, logs: [] };
  const models = {
    ProfileModel: deps.ProfileModel || StProfile,
    NotificationModel: deps.NotificationModel || StNotification,
    LogModel: deps.LogModel || StNotificationLog,
  };
  if (reminderKey && await models.NotificationModel.findOne({ user: userId, reminderKey })) {
    return { deduplicated: true, notification: null, logs: [] };
  }
  const profile = await models.ProfileModel.findOne({ user: userId });
  const prefs = readPrefs(profile);
  const inApp = await dispatchInApp({ userId, type, title, message, link, reminderKey }, prefs, models);
  if (inApp.deduplicated) return { deduplicated: true, notification: null, logs: [] };

  const smsConfig = getSmsConfig(deps.env || process.env);
  const smsLog = await dispatchSms({ userId, title, message, notificationId: inApp.notification?._id }, prefs, smsConfig, deps.fetchImpl || fetch, models.LogModel);
  const logs = [inApp.log, smsLog].filter(Boolean);
  return { deduplicated: false, notification: inApp.notification, logs };
}

// Wraps notify() so secondary notification errors never interrupt the primary API response.
export async function safeNotify(payload, deps = {}) {
  try {
    return await notify(payload, deps);
  } catch {
    return { skipped: true, notification: null, logs: [] };
  }
}
// ===== FEATURE: Study Section notifications and SMS delivery (FN 4.3 & NFN 11) - END =====
