// This controller handles atomic Study slot bookings, rescheduling, cancellation, and Calendar sync.
import mongoose from "mongoose";
import { User } from "../../models/user.model.js";
import { StBooking } from "../../models/study/booking.model.js";
import { StConsultation } from "../../models/study/consultation.model.js";
import { validateBookingRange } from "../../utils/study/booking-slots.js";
import { createCalendarEvent, deleteCalendarEvent, updateCalendarEvent } from "../../utils/study/google-calendar.js";
import { safeNotify } from "../../utils/study/notify.js";
import { syncUpcomingSessionReminders } from "../../utils/study/reminders.js";

// Validates an incoming booking payload and checks helperId & optional consultationId.
export function parseBookingRequest(body = {}, seekerId = "") {
  const helperId = typeof body.helperId === "string" ? body.helperId.trim() : "";
  const consultationId = typeof body.consultationId === "string" ? body.consultationId.trim() : "";
  if (!helperId || !mongoose.isValidObjectId(helperId)) return { error: "A valid helperId is required" };
  if (String(helperId) === String(seekerId)) return { error: "You cannot book a session with yourself" };
  if (consultationId && !mongoose.isValidObjectId(consultationId)) return { error: "Invalid consultationId" };
  const range = validateBookingRange(body.startAt, body.endAt);
  if (range.error) return range;
  return { data: { helperId, consultationId: consultationId || null, ...range.data } };
}

// Checks whether a helper already has an active overlapping booking.
async function hasOverlap(helperId, startAt, endAt, excludeId = null) {
  const filter = {
    helper: helperId,
    status: { $in: ["Booked", "Rescheduled"] },
    startAt: { $lt: endAt },
    endAt: { $gt: startAt },
  };
  if (excludeId) filter._id = { $ne: excludeId };
  return Boolean(await StBooking.findOne(filter).select("_id"));
}

// ===== FEATURE: Study Section consultation bookings (FN 4.2) - START =====
// GET /api/study/bookings - lists booked sessions where the logged-in user is seeker or helper.
export async function listBookings(req, res) {
  await syncUpcomingSessionReminders(req.user.id).catch(() => {});
  const filter = { $or: [{ seeker: req.user.id }, { helper: req.user.id }] };
  if (["Booked", "Rescheduled", "Cancelled"].includes(req.query?.status)) filter.status = req.query.status;
  const bookings = await StBooking.find(filter)
    .sort({ startAt: 1 })
    .populate("seeker", "name email tag")
    .populate("helper", "name email tag")
    .populate("consultation", "status topic message");
  res.json({ total: bookings.length, bookings });
}

// POST /api/study/bookings - atomically reserves a helper slot and syncs Google Calendar.
export async function createBooking(req, res) {
  const { error, data } = parseBookingRequest(req.body, req.user.id);
  if (error) return res.status(400).json({ message: error });
  const helper = await User.findById(data.helperId).select("name email");
  if (!helper) return res.status(404).json({ message: "Helper not found" });
  if (data.consultationId) {
    const consult = await StConsultation.findOne({ _id: data.consultationId, seeker: req.user.id, helper: data.helperId, status: "Accepted" });
    if (!consult) return res.status(409).json({ message: "Linked consultation must be Accepted before booking" });
  }
  if (await hasOverlap(data.helperId, data.startAt, data.endAt)) {
    return res.status(409).json({ message: "This time slot is already booked. Please choose another." });
  }

  let booking;
  try {
    booking = await StBooking.create({
      consultation: data.consultationId,
      seeker: req.user.id,
      helper: data.helperId,
      startAt: data.startAt,
      endAt: data.endAt,
    });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: "This time slot was just booked by someone else" });
    throw err;
  }

  const cal = await createCalendarEvent({
    summary: `Study Session: ${req.user.name || "Student"} & ${helper.name}`,
    startAt: data.startAt,
    endAt: data.endAt,
    attendeeEmails: [req.user.email, helper.email],
  });
  booking = await StBooking.findByIdAndUpdate(
    booking._id,
    { $set: { calendarEventId: cal.calendarEventId, meetingLink: cal.meetingLink, calendarStatus: cal.calendarStatus } },
    { returnDocument: "after" }
  ).populate("seeker", "name email tag").populate("helper", "name email tag");
  const when = new Date(data.startAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  await safeNotify({ userId: data.helperId, type: "session", title: "New session booked", message: `${req.user.name} booked a session for ${when}.`, link: "#/bookings" });
  await safeNotify({ userId: req.user.id, type: "session", title: "Session confirmed", message: `Your session with ${helper.name} is booked for ${when}.`, link: "#/bookings" });
  res.status(201).json({ message: "Session booked", booking });
}

// PATCH /api/study/bookings/:id/reschedule - moves an active booking to a new non-conflicting slot.
export async function rescheduleBooking(req, res) {
  const range = validateBookingRange(req.body?.startAt, req.body?.endAt);
  if (range.error) return res.status(400).json({ message: range.error });
  const existing = await StBooking.findById(req.params.id);
  if (!existing) return res.status(404).json({ message: "Booking not found" });
  const me = String(req.user.id);
  if (me !== String(existing.seeker) && me !== String(existing.helper)) return res.status(403).json({ message: "Not authorized for this booking" });
  if (existing.status === "Cancelled") return res.status(409).json({ message: "Cancelled bookings cannot be rescheduled" });
  if (await hasOverlap(existing.helper, range.data.startAt, range.data.endAt, existing._id)) {
    return res.status(409).json({ message: "That new slot overlaps an existing booking" });
  }

  const cal = await updateCalendarEvent(existing.calendarEventId, range.data);
  try {
    const updated = await StBooking.findOneAndUpdate(
      { _id: existing._id, status: { $in: ["Booked", "Rescheduled"] } },
      { $set: { startAt: range.data.startAt, endAt: range.data.endAt, status: "Rescheduled", calendarStatus: cal.calendarStatus } },
      { returnDocument: "after" }
    ).populate("seeker", "name email tag").populate("helper", "name email tag");
    if (!updated) return res.status(409).json({ message: "Booking could not be rescheduled" });
    const otherId = me === String(existing.seeker) ? existing.helper : existing.seeker;
    const when = new Date(range.data.startAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
    await safeNotify({ userId: otherId, type: "session", title: "Session rescheduled", message: `${req.user.name} moved your study session to ${when}.`, link: "#/bookings" });
    return res.json({ message: "Session rescheduled", booking: updated });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: "That slot was just booked by someone else" });
    throw err;
  }
}

// PATCH /api/study/bookings/:id/cancel - cancels an active booking and removes its Calendar event.
export async function cancelBooking(req, res) {
  const existing = await StBooking.findById(req.params.id);
  if (!existing) return res.status(404).json({ message: "Booking not found" });
  const me = String(req.user.id);
  if (me !== String(existing.seeker) && me !== String(existing.helper)) return res.status(403).json({ message: "Not authorized for this booking" });

  const updated = await StBooking.findOneAndUpdate(
    { _id: existing._id, status: { $in: ["Booked", "Rescheduled"] } },
    { $set: { status: "Cancelled" } },
    { returnDocument: "after" }
  ).populate("seeker", "name email tag").populate("helper", "name email tag");
  if (!updated) return res.status(409).json({ message: "Booking is already cancelled" });
  await deleteCalendarEvent(existing.calendarEventId);
  const otherId = me === String(existing.seeker) ? existing.helper : existing.seeker;
  await safeNotify({ userId: otherId, type: "session", title: "Session cancelled", message: `${req.user.name} cancelled your booked study session.`, link: "#/bookings" });
  res.json({ message: "Session cancelled", booking: updated });
}
// ===== FEATURE: Study Section consultation bookings (FN 4.2) - END =====
