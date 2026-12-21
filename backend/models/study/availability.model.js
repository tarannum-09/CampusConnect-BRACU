// This model stores a Study Section helper's available consultation time windows in st_availabilities.
// ===== FEATURE: Study Section helper availability schema (FN 4.2) - START =====
import mongoose from "mongoose";

const availabilitySchema = new mongoose.Schema(
  {
    helper: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    dayOfWeek: { type: Number, min: 0, max: 6, default: null },
    date: { type: String, trim: true, default: "" },
    startTime: { type: String, required: true, trim: true },
    endTime: { type: String, required: true, trim: true },
    slotMinutes: { type: Number, required: true, min: 15, max: 180, default: 30 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

availabilitySchema.index({ helper: 1, active: 1, dayOfWeek: 1, date: 1 });

export const StAvailability = mongoose.model("StAvailability", availabilitySchema, "st_availabilities");
// ===== FEATURE: Study Section helper availability schema (FN 4.2) - END =====
