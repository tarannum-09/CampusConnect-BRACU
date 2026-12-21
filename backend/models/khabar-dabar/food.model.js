// This model stores Khabar Dabar menu items in the kd_foods collection.
// ===== FEATURE: KD food menu data - START =====
import mongoose from "mongoose";
import { CATEGORIES, STATIONS } from "../../config/khabar-dabar/constants.js";

const foodSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, default: "", trim: true, maxlength: 200 },
    price: { type: Number, required: true, min: 0 },
    category: { type: String, enum: CATEGORIES, required: true },
    stations: { type: [{ type: String, enum: STATIONS }], validate: (v) => v.length > 0 },
    image: { type: String, default: "" },
    available: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    // Send `id` (string) to the frontend instead of `_id` / `__v`
    toJSON: { virtuals: true, versionKey: false, transform: (_, ret) => { delete ret._id; } },
  }
);

export const KdFood = mongoose.model("KdFood", foodSchema, "kd_foods");
// ===== FEATURE: KD food menu data - END =====
