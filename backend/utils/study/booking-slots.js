// This helper validates availability windows and builds open consultation time slots.
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// ===== FEATURE: Study Section availability slot helpers (FN 4.2) - START =====
// Converts an HH:MM string into minutes since midnight, or -1 if invalid.
export function parseTimeMinutes(value) {
  const match = typeof value === "string" ? value.trim().match(TIME_RE) : null;
  return match ? Number(match[1]) * 60 + Number(match[2]) : -1;
}

// Validates a list of helper availability slot windows.
export function validateAvailabilityList(slots) {
  if (!Array.isArray(slots)) return { error: "slots must be an array" };
  const cleaned = [];
  for (const raw of slots) {
    const startMin = parseTimeMinutes(raw?.startTime);
    const endMin = parseTimeMinutes(raw?.endTime);
    const slotMinutes = Number(raw?.slotMinutes ?? 30);
    const date = typeof raw?.date === "string" ? raw.date.trim() : "";
    const hasDay = raw?.dayOfWeek !== undefined && raw?.dayOfWeek !== null && raw?.dayOfWeek !== "";
    const dayOfWeek = hasDay ? Number(raw.dayOfWeek) : null;

    if (startMin < 0 || endMin < 0 || endMin <= startMin) return { error: "Each slot needs valid HH:MM startTime before endTime" };
    if (!Number.isInteger(slotMinutes) || slotMinutes < 15 || slotMinutes > 180) return { error: "slotMinutes must be an integer between 15 and 180" };
    if (!date && (dayOfWeek === null || !Number.isInteger(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6)) {
      return { error: "Each slot needs either a dayOfWeek (0-6) or a YYYY-MM-DD date" };
    }
    if (date && !DATE_RE.test(date)) return { error: "date must follow YYYY-MM-DD format" };
    cleaned.push({ dayOfWeek: date ? null : dayOfWeek, date, startTime: raw.startTime.trim(), endTime: raw.endTime.trim(), slotMinutes, active: raw?.active !== false });
  }
  return { data: cleaned };
}

// Validates a booking startAt/endAt range and ensures it is in the future.
export function validateBookingRange(startRaw, endRaw, nowMs = Date.now()) {
  const start = new Date(startRaw);
  const end = new Date(endRaw);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return { error: "Valid startAt and endAt ISO dates are required" };
  if (end <= start) return { error: "endAt must be after startAt" };
  if (start.getTime() <= nowMs) return { error: "Booking time must be in the future" };
  const minutes = (end.getTime() - start.getTime()) / 60000;
  if (minutes < 15 || minutes > 180) return { error: "Session duration must be between 15 and 180 minutes" };
  return { data: { startAt: start, endAt: end } };
}

// Expands one day's availability windows into discrete ISO slots excluding booked overlaps.
function expandWindowForDate(win, year, month, day, bookedRanges, nowMs) {
  const startMin = parseTimeMinutes(win.startTime);
  const endMin = parseTimeMinutes(win.endTime);
  const results = [];
  for (let min = startMin; min + win.slotMinutes <= endMin; min += win.slotMinutes) {
    const startAt = new Date(year, month, day, Math.floor(min / 60), min % 60, 0, 0);
    const endAt = new Date(startAt.getTime() + win.slotMinutes * 60000);
    if (startAt.getTime() <= nowMs) continue;
    const conflict = bookedRanges.some((b) => startAt < b.endAt && endAt > b.startAt);
    if (!conflict) results.push({ startAt: startAt.toISOString(), endAt: endAt.toISOString(), slotMinutes: win.slotMinutes });
  }
  return results;
}

// Generates upcoming open bookable slots from active availability windows over the next N days.
export function buildOpenSlots(windows, bookings, { days = 7, now = Date.now() } = {}) {
  const bookedRanges = bookings.map((b) => ({ startAt: new Date(b.startAt), endAt: new Date(b.endAt) }));
  const base = new Date(now);
  const open = [];
  for (let offset = 0; offset < days; offset += 1) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset);
    const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const matching = windows.filter((w) => w.active && (w.date ? w.date === dateKey : w.dayOfWeek === d.getDay()));
    for (const win of matching) open.push(...expandWindowForDate(win, d.getFullYear(), d.getMonth(), d.getDate(), bookedRanges, now));
  }
  return open.sort((a, b) => a.startAt.localeCompare(b.startAt));
}
// ===== FEATURE: Study Section availability slot helpers (FN 4.2) - END =====
