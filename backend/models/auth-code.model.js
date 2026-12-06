// This model stores one-time student verification code hashes until they expire.
// ===== FEATURE: Student email verification codes - START =====
import mongoose from "mongoose";

const authCodeSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    fullName: { type: String, default: "" },
    studentId: { type: String, default: "" },
    isRegistration: { type: Boolean, default: false },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    usable: { type: Boolean, default: false },
    expiresAt: { type: Date, required: true },
    deleteAt: { type: Date, required: true },
  },
  { timestamps: true }
);

authCodeSchema.index({ deleteAt: 1 }, { expireAfterSeconds: 0 });
authCodeSchema.index({ email: 1, createdAt: 1 });

export const AuthCode = mongoose.model("AuthCode", authCodeSchema, "auth_codes");
// ===== FEATURE: Student email verification codes - END =====
