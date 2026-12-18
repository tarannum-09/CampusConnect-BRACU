// This model stores booked Study Section consultation sessions and Google Calendar links in st_bookings.
// ===== FEATURE: Study Section consultation booking schema (FN 4.2) - START =====
import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    consultation: { type: mongoose.Schema.Types.ObjectId, ref: "StConsultation", default: null },
    seeker: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    helper: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
    status: { type: String, enum: ["Booked", "Rescheduled", "Cancelled"], default: "Booked" },
    calendarEventId: { type: String, default: "" },
    meetingLink: { type: String, default: "" },
    calendarStatus: { type: String, enum: ["synced", "skipped", "failed"], default: "skipped" },
  },
  { timestamps: true }
);

bookingSchema.index(
  { helper: 1, startAt: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ["Booked", "Rescheduled"] } }, name: "StUniqueActiveHelperSlot" }
);
bookingSchema.index({ seeker: 1, startAt: 1 });
bookingSchema.index({ helper: 1, startAt: 1 });

export const StBooking = mongoose.model("StBooking", bookingSchema, "st_bookings");
// ===== FEATURE: Study Section consultation booking schema (FN 4.2) - END =====
