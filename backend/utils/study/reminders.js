// This helper creates deduplicated reminders for upcoming booked Study Section sessions.
import { DEFAULT_REMINDER_HOURS } from "../../config/study/constants.js";
import { StBooking } from "../../models/study/booking.model.js";
import { notify } from "./notify.js";

// ===== FEATURE: Study Section upcoming session reminders (FN 4.3) - START =====
// Reads the configured reminder lookahead window in hours.
export function getReminderHours(env = process.env) {
  const parsed = Number(env.ST_REMINDER_HOURS);
  if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_REMINDER_HOURS;
  return parsed;
}

// Builds a unique deduplication key tied to booking ID and scheduled start time.
export function buildBookingReminderKey(booking) {
  return `booking:${booking._id}:${new Date(booking.startAt).getTime()}`;
}

// Formats a readable reminder message for an upcoming consultation booking.
function formatReminderMessage(booking) {
  const when = new Date(booking.startAt).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  return `Your study session starts on ${when}. Open Sessions to view details or meeting link.`;
}

// Ensures each upcoming active booking for userId triggers exactly one reminder notification.
export async function syncUpcomingSessionReminders(userId, deps = {}) {
  if (!userId) return { checked: 0, created: 0 };
  const BookingModel = deps.BookingModel || StBooking;
  const notifyFn = deps.notifyFn || ((payload) => notify(payload, deps));
  const now = deps.now ?? Date.now();
  const windowEnd = new Date(now + getReminderHours(deps.env || process.env) * 60 * 60 * 1000);

  const bookings = await BookingModel.find({
    $or: [{ seeker: userId }, { helper: userId }],
    status: { $in: ["Booked", "Rescheduled"] },
    startAt: { $gte: new Date(now), $lte: windowEnd },
  });

  let created = 0;
  for (const booking of bookings) {
    const result = await notifyFn({
      userId,
      type: "reminder",
      title: "Upcoming study session reminder",
      message: formatReminderMessage(booking),
      link: "#/bookings",
      reminderKey: buildBookingReminderKey(booking),
    });
    if (!result?.deduplicated && !result?.skipped) created += 1;
  }
  return { checked: bookings.length, created };
}
// ===== FEATURE: Study Section upcoming session reminders (FN 4.3) - END =====
