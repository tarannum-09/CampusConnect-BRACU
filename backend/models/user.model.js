// This model stores shared student, admin, and CampusConnect admin accounts.
// ===== FEATURE: Shared user accounts - START =====
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    studentId: { type: String, default: "", trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    passwordHash: { type: String, default: "" },
    role: { type: String, enum: ["user", "student", "admin", "campus_admin"], required: true },
    tag: { type: String, default: "" },
    emailVerified: { type: Boolean, default: false },
    isDemo: { type: Boolean, default: false },
    section: { type: String, default: "" },
    status: { type: String, enum: ["active", "pending", "rejected"], default: "active" },
    approvedOnce: { type: Boolean, default: false },
  },
  { timestamps: true }
);

userSchema.index({ email: 1, role: 1 }, { unique: true, name: "email_role_unique" });

export const User = mongoose.model("User", userSchema);
// ===== FEATURE: Shared user accounts - END =====
