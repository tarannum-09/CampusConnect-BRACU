// These tests verify FN 4.2 availability/booking models, slot math, validation, and Calendar fallback.
import assert from "node:assert/strict";
import test from "node:test";
import { parseBookingRequest } from "../../controllers/study/booking.controller.js";
import { StAvailability } from "../../models/study/availability.model.js";
import { StBooking } from "../../models/study/booking.model.js";
import { buildOpenSlots, validateAvailabilityList, validateBookingRange } from "../../utils/study/booking-slots.js";
import { createCalendarEvent, deleteCalendarEvent, getGoogleCalendarConfig, updateCalendarEvent } from "../../utils/study/google-calendar.js";

test("uses StAvailability and StBooking model/collection prefixes", () => {
  assert.equal(StAvailability.modelName, "StAvailability");
  assert.equal(StAvailability.collection.name, "st_availabilities");
  assert.equal(StBooking.modelName, "StBooking");
  assert.equal(StBooking.collection.name, "st_bookings");
});

test("validates availability windows and booking time ranges", () => {
  assert.match(validateAvailabilityList("bad").error, /array/);
  assert.match(validateAvailabilityList([{ dayOfWeek: 1, startTime: "18:00", endTime: "17:00" }]).error, /before endTime/);
  assert.match(validateAvailabilityList([{ dayOfWeek: 9, startTime: "10:00", endTime: "11:00" }]).error, /dayOfWeek/);
  assert.match(validateAvailabilityList([{ date: "19-12-2026", startTime: "10:00", endTime: "11:00" }]).error, /YYYY-MM-DD/);

  const valid = validateAvailabilityList([{ date: "2026-12-25", startTime: "10:00", endTime: "11:30", slotMinutes: 30 }]);
  assert.equal(valid.error, undefined);
  assert.equal(valid.data.length, 1);

  const now = Date.parse("2026-12-19T00:00:00Z");
  assert.match(validateBookingRange("2026-12-18T10:00:00Z", "2026-12-18T10:30:00Z", now).error, /future/);
  assert.match(validateBookingRange("2026-12-20T10:00:00Z", "2026-12-20T10:10:00Z", now).error, /15 and 180/);
  assert.equal(validateBookingRange("2026-12-20T10:00:00Z", "2026-12-20T10:30:00Z", now).error, undefined);

  assert.match(parseBookingRequest({ helperId: "507f1f77bcf86cd799439011", startAt: "2027-01-01T10:00:00Z", endAt: "2027-01-01T10:30:00Z" }, "507f1f77bcf86cd799439011").error, /yourself/);
});

test("builds open slots and excludes overlapping booked ranges", () => {
  const now = new Date(2026, 11, 20, 8, 0, 0).getTime();
  const bookedStart = new Date(2026, 11, 20, 10, 30, 0);
  const bookedEnd = new Date(2026, 11, 20, 11, 0, 0);
  const windows = [{ date: "2026-12-20", startTime: "10:00", endTime: "11:30", slotMinutes: 30, active: true }];
  const open = buildOpenSlots(windows, [{ startAt: bookedStart, endAt: bookedEnd }], { days: 2, now });
  assert.equal(open.length, 2);
  assert.equal(new Date(open[0].startAt).getHours(), 10);
  assert.equal(new Date(open[0].startAt).getMinutes(), 0);
  assert.equal(new Date(open[1].startAt).getHours(), 11);
  assert.equal(new Date(open[1].startAt).getMinutes(), 0);
});

test("falls back gracefully when ST_GOOGLE_* is unconfigured and syncs when configured", async () => {
  const keys = ["ST_GOOGLE_ACCESS_TOKEN", "ST_GOOGLE_CLIENT_ID", "ST_GOOGLE_CLIENT_SECRET", "ST_GOOGLE_REFRESH_TOKEN", "ST_GOOGLE_CALENDAR_ID"];
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  keys.forEach((k) => { delete process.env[k]; });

  assert.equal(getGoogleCalendarConfig().configured, false);
  assert.deepEqual(await createCalendarEvent({ summary: "Test", startAt: "2027-01-01T10:00:00Z", endAt: "2027-01-01T10:30:00Z", attendeeEmails: ["a@g.bracu.ac.bd"] }), {
    calendarStatus: "skipped", calendarEventId: "", meetingLink: "",
  });
  assert.deepEqual(await updateCalendarEvent("ev1", { startAt: "2027-01-01T11:00:00Z", endAt: "2027-01-01T11:30:00Z" }), { calendarStatus: "skipped" });
  assert.deepEqual(await deleteCalendarEvent("ev1"), { calendarStatus: "skipped" });

  process.env.ST_GOOGLE_ACCESS_TOKEN = "fake-token";
  process.env.ST_GOOGLE_CALENDAR_ID = "primary";
  const fakeFetch = async (url, init) => {
    if (init.method === "POST") return { ok: true, async json() { return { id: "evt-1", hangoutLink: "https://meet.google.com/abc-defg-hij" }; } };
    return { ok: true, status: 200, async json() { return {}; } };
  };
  assert.deepEqual(await createCalendarEvent({ summary: "Test", startAt: "2027-01-01T10:00:00Z", endAt: "2027-01-01T10:30:00Z", attendeeEmails: ["a@g.bracu.ac.bd", "b@g.bracu.ac.bd"] }, fakeFetch), {
    calendarStatus: "synced", calendarEventId: "evt-1", meetingLink: "https://meet.google.com/abc-defg-hij",
  });
  assert.deepEqual(await updateCalendarEvent("evt-1", { startAt: "2027-01-01T11:00:00Z", endAt: "2027-01-01T11:30:00Z" }, fakeFetch), { calendarStatus: "synced" });
  assert.deepEqual(await deleteCalendarEvent("evt-1", fakeFetch), { calendarStatus: "synced" });

  keys.forEach((k) => { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; });
});
