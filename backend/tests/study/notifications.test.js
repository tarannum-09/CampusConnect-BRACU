// These tests verify FN 4.3 notification models, SMS dispatch, delivery logs, prefs, and reminder deduplication.
import assert from "node:assert/strict";
import test from "node:test";
import { validatePreferencesInput } from "../../controllers/study/notification.controller.js";
import { StNotificationLog } from "../../models/study/notification-log.model.js";
import { StNotification } from "../../models/study/notification.model.js";
import { StProfile } from "../../models/study/profile.model.js";
import { getSmsConfig, notify, sendSmsMessage } from "../../utils/study/notify.js";
import { buildBookingReminderKey, syncUpcomingSessionReminders } from "../../utils/study/reminders.js";

// Creates an in-memory notification store matching the Mongoose methods used by notify() and reminders.js.
function createFakeNotifyStore({ profile = null, bookings = [] } = {}) {
  const notifications = [];
  const logs = [];
  const ProfileModel = { async findOne() { return profile; } };
  const NotificationModel = {
    async findOne(filter) {
      return notifications.find((n) => String(n.user) === String(filter.user) && n.reminderKey === filter.reminderKey) || null;
    },
    async create(doc) {
      if (doc.reminderKey && notifications.some((n) => String(n.user) === String(doc.user) && n.reminderKey === doc.reminderKey)) {
        const err = new Error("duplicate");
        err.code = 11000;
        throw err;
      }
      const saved = { _id: `n-${notifications.length + 1}`, ...doc, createdAt: new Date() };
      notifications.push(saved);
      return saved;
    },
  };
  const LogModel = {
    async create(doc) {
      const saved = { _id: `l-${logs.length + 1}`, ...doc, createdAt: new Date() };
      logs.push(saved);
      return saved;
    },
  };
  const BookingModel = {
    async find(filter) {
      return bookings.filter((b) => {
        const active = filter.status.$in.includes(b.status);
        const start = new Date(b.startAt).getTime();
        return active && start >= filter.startAt.$gte.getTime() && start <= filter.startAt.$lte.getTime();
      });
    },
  };
  return { notifications, logs, deps: { ProfileModel, NotificationModel, LogModel, BookingModel } };
}

test("uses StNotification, StNotificationLog, and StProfile notificationPrefs fields", () => {
  assert.equal(StNotification.modelName, "StNotification");
  assert.equal(StNotification.collection.name, "st_notifications");
  assert.equal(StNotificationLog.modelName, "StNotificationLog");
  assert.equal(StNotificationLog.collection.name, "st_notification_logs");
  assert.equal(StProfile.schema.path("notificationPrefs.inApp").options.default, true);
  assert.equal(StProfile.schema.path("notificationPrefs.sms").options.default, false);
  assert.equal(StProfile.schema.path("phone").options.default, "");
});

test("validates notification preferences and phone numbers", () => {
  assert.match(validatePreferencesInput({ inApp: "yes", sms: false }).error, /true or false/);
  assert.match(validatePreferencesInput({ inApp: true, sms: true, phone: "" }).error, /phone number/);
  assert.match(validatePreferencesInput({ inApp: true, sms: false, phone: "abc" }).error, /valid phone/);
  assert.deepEqual(validatePreferencesInput({ inApp: true, sms: true, phone: "+880 1700-000000" }).data, {
    inApp: true,
    sms: true,
    phone: "+8801700000000",
  });
});

test("dispatches in-app and skips disabled SMS while logging both attempts", async () => {
  const store = createFakeNotifyStore({ profile: { notificationPrefs: { inApp: true, sms: false }, phone: "" } });
  const res = await notify(
    { userId: "u1", type: "quote", title: "New quote", message: "৳300 quoted", link: "#/topics/t1" },
    { ...store.deps, env: {} }
  );
  assert.equal(res.deduplicated, false);
  assert.equal(store.notifications.length, 1);
  assert.deepEqual(store.logs.map((l) => `${l.channel}:${l.status}`), ["in_app:sent", "sms:skipped_disabled"]);
});

test("logs skipped_disabled when inApp is off and handles SMS sent and failed states", async () => {
  assert.equal(getSmsConfig({}).configured, false);
  const env = { ST_SMS_API_URL: "https://sms.example.test/send", ST_SMS_API_KEY: "test-key", ST_SMS_SENDER_ID: "Campus" };
  const store = createFakeNotifyStore({ profile: { notificationPrefs: { inApp: false, sms: true }, phone: "+8801700000000" } });

  const okFetch = async () => ({ ok: true, status: 200, async text() { return "queued-123"; } });
  await notify({ userId: "u2", type: "payment", title: "Escrow funded", message: "৳500 held" }, { ...store.deps, env, fetchImpl: okFetch });
  assert.equal(store.notifications.length, 0);
  assert.deepEqual(store.logs.map((l) => `${l.channel}:${l.status}`), ["in_app:skipped_disabled", "sms:sent"]);
  assert.equal(store.logs[1].providerMessage, "queued-123");

  const failFetch = async () => ({ ok: false, status: 502, async text() { return "Gateway error"; } });
  assert.deepEqual(await sendSmsMessage({ phone: "+8801700000000", text: "Hi" }, getSmsConfig(env), failFetch), {
    status: "failed",
    providerMessage: "Gateway error",
  });
});

test("deduplicates upcoming session reminders across repeated sync runs", async () => {
  const now = Date.parse("2026-12-19T10:00:00Z");
  const bookingSoon = { _id: "b1", seeker: "u1", helper: "u2", status: "Booked", startAt: "2026-12-19T18:00:00Z" };
  const bookingLater = { _id: "b2", seeker: "u1", helper: "u2", status: "Booked", startAt: "2026-12-25T18:00:00Z" };
  const store = createFakeNotifyStore({ profile: { notificationPrefs: { inApp: true, sms: false } }, bookings: [bookingSoon, bookingLater] });

  assert.equal(buildBookingReminderKey(bookingSoon), `booking:b1:${Date.parse("2026-12-19T18:00:00Z")}`);
  const first = await syncUpcomingSessionReminders("u1", { ...store.deps, now, env: { ST_REMINDER_HOURS: "24" } });
  const second = await syncUpcomingSessionReminders("u1", { ...store.deps, now, env: { ST_REMINDER_HOURS: "24" } });

  assert.deepEqual(first, { checked: 1, created: 1 });
  assert.deepEqual(second, { checked: 1, created: 0 });
  assert.equal(store.notifications.length, 1);
  assert.equal(store.notifications[0].type, "reminder");
  assert.equal(store.logs.length, 2);
});
