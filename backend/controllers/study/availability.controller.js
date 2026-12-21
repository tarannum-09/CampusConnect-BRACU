// This controller lets helpers manage availability slots and seekers view open slots.
import mongoose from "mongoose";
import { StAvailability } from "../../models/study/availability.model.js";
import { StBooking } from "../../models/study/booking.model.js";
import { buildOpenSlots, validateAvailabilityList } from "../../utils/study/booking-slots.js";

// ===== FEATURE: Study Section helper availability (FN 4.2) - START =====
// GET /api/study/availability - returns own windows or a helper's open bookable slots.
export async function getAvailability(req, res) {
  const helperId = req.query?.helperId ? String(req.query.helperId) : String(req.user.id);
  if (!mongoose.isValidObjectId(helperId)) return res.status(400).json({ message: "Invalid helperId" });

  const days = Math.min(28, Math.max(1, parseInt(req.query?.days, 10) || 7));
  const now = Date.now();
  const rangeEnd = new Date(now + days * 24 * 60 * 60 * 1000);
  const [windows, bookings] = await Promise.all([
    StAvailability.find({ helper: helperId }).sort({ date: 1, dayOfWeek: 1, startTime: 1 }),
    StBooking.find({
      helper: helperId,
      status: { $in: ["Booked", "Rescheduled"] },
      startAt: { $lte: rangeEnd },
      endAt: { $gte: new Date(now) },
    }).select("startAt endAt"),
  ]);

  const openSlots = buildOpenSlots(windows, bookings, { days, now });
  res.json({ helperId, windows, openSlots });
}

// PUT /api/study/availability - replaces the logged-in helper's availability windows.
export async function saveAvailability(req, res) {
  const { error, data } = validateAvailabilityList(req.body?.slots);
  if (error) return res.status(400).json({ message: error });

  await StAvailability.deleteMany({ helper: req.user.id });
  const docs = data.map((slot) => ({ ...slot, helper: req.user.id }));
  const windows = docs.length ? await StAvailability.insertMany(docs) : [];
  res.json({ message: "Availability updated", windows });
}
// ===== FEATURE: Study Section helper availability (FN 4.2) - END =====
