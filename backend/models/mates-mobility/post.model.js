// This model stores Mates & Mobility mate requests and accepted match groups.
// ===== FEATURE: MM mate request posts - START =====
import mongoose from "mongoose";
import { MM_CATEGORIES, MM_GENDERS, MM_STATUSES } from "../../config/mates-mobility/constants.js";

const acceptedMemberSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, default: "", trim: true },
    contactPhone: { type: String, default: "", trim: true },
    joinedAt: { type: Date, default: Date.now },
    confirmed: { type: Boolean, default: false },
  },
  { _id: false }
);

const mmPostSchema = new mongoose.Schema(
  {
    posterId: { type: String, required: true, index: true },
    posterName: { type: String, required: true, trim: true },
    posterEmail: { type: String, default: "", trim: true },
    posterTag: { type: String, default: "student", trim: true },
    category: { type: String, enum: MM_CATEGORIES, required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    purpose: { type: String, required: true, trim: true, maxlength: 500 },
    area: { type: String, required: true, trim: true, index: true },
    pickupPlace: { type: String, default: "", trim: true },
    destinationPlace: { type: String, default: "", trim: true },
    lat: { type: Number, default: 23.7726 },
    lng: { type: Number, default: 90.4253 },
    eventDate: { type: String, required: true, trim: true, index: true },
    eventTime: { type: String, required: true, trim: true },
    expiresAt: { type: Date, required: true, index: true },
    seatsNeeded: { type: Number, required: true, min: 1, max: 20 },
    seatsLeft: { type: Number, required: true, min: 0, max: 20 },
    genderPreference: { type: String, enum: MM_GENDERS, default: "Any" },
    department: { type: String, default: "", trim: true },
    budget: { type: Number, default: 0, min: 0 },
    habits: {
      smoking: { type: String, default: "Any", trim: true },
      sleepSchedule: { type: String, default: "Flexible", trim: true },
      cleanliness: { type: String, default: "Moderate", trim: true },
      notes: { type: String, default: "", trim: true, maxlength: 200 },
    },
    companionsNote: { type: String, default: "", trim: true, maxlength: 240 },
    contactPhone: { type: String, default: "", trim: true },
    contactNote: { type: String, default: "", trim: true },
    status: { type: String, enum: MM_STATUSES, default: "Open", index: true },
    acceptedUsers: { type: [acceptedMemberSchema], default: [] },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const MmPost = mongoose.model("MmPost", mmPostSchema, "mm_posts");
// ===== FEATURE: MM mate request posts - END =====
