// This model stores admin-editable Study Section commission settings in st_settings.
// ===== FEATURE: Study Section commission settings schema - START =====
import mongoose from "mongoose";
import { DEFAULT_COMMISSION_PERCENT } from "../../config/study/constants.js";

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: "default" },
    commissionPercent: { type: Number, required: true, min: 0, max: 100, default: DEFAULT_COMMISSION_PERCENT },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

export const StSettings = mongoose.model("StSettings", settingsSchema, "st_settings");
// ===== FEATURE: Study Section commission settings schema - END =====
