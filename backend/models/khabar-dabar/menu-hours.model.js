// This model stores Khabar Dabar's individual and shared meal windows.
// ===== FEATURE: KD meal-hour data - START =====
import mongoose from "mongoose";
import { CATEGORIES, DEFAULT_SHARED_MEAL_HOURS } from "../../config/khabar-dabar/constants.js";

const mealHoursSchema = new mongoose.Schema(
  {
    category: { type: String, enum: CATEGORIES, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
  },
  { _id: false }
);

const sharedMealHoursSchema = new mongoose.Schema(
  {
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
  },
  { _id: false }
);

const menuHoursSchema = new mongoose.Schema(
  {
    _id: String,
    mode: { type: String, enum: ["individual", "shared"], default: "individual" },
    meals: { type: [mealHoursSchema], required: true },
    sharedHours: {
      type: sharedMealHoursSchema,
      default: () => ({ ...DEFAULT_SHARED_MEAL_HOURS }),
    },
  },
  { versionKey: false }
);

export const KdMenuHours = mongoose.model("KdMenuHours", menuHoursSchema, "kd_menu_hours");
// ===== FEATURE: KD meal-hour data - END =====
