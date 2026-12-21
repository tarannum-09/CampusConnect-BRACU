// This file holds small shared helper functions for Mates & Mobility controllers.
import mongoose from "mongoose";
import { MmNotification } from "../../models/mates-mobility/notification.model.js";
import { MmSuspension } from "../../models/mates-mobility/suspension.model.js";

// ===== FEATURE: MM controller helpers - START =====
// This function trims text inputs safely.
export function cleanText(value) {
  return typeof value === "string" ? value.trim() : "";
}

// This function checks if a MongoDB ObjectId parameter is valid.
export function isValidId(id) {
  return mongoose.isValidObjectId(id);
}

// This function checks whether the current user has admin moderation access.
export function isAdminUser(user) {
  return Boolean(
    user &&
    (user.role === "campus_admin" ||
      (user.role === "admin" && user.section === "mates-mobility"))
  );
}

// This function checks if a user is currently suspended in Mates & Mobility.
export async function checkNotSuspended(userId) {
  const record = await MmSuspension.findOne({ userId: String(userId), active: true });
  return record ? record.reason || "Your Mates & Mobility account is suspended." : "";
}

// This function creates an in-app notification for a Mates & Mobility user.
export async function notifyUser({ userId, type, title, message, postId = null }) {
  if (!userId) return null;
  return MmNotification.create({ userId: String(userId), type, title, message, postId });
}

// This function hides private contact details unless the viewer is the poster or an accepted mate.
export function formatPostForViewer(post, viewerId) {
  const plain = post.toObject ? post.toObject() : { ...post };
  const isPoster = String(plain.posterId) === String(viewerId);
  const isAccepted = (plain.acceptedUsers || []).some((m) => String(m.userId) === String(viewerId));
  const canSeePrivate = isPoster || isAccepted;

  if (!canSeePrivate) {
    delete plain.contactPhone;
    delete plain.contactNote;
    delete plain.posterEmail;
    plain.acceptedUsers = (plain.acceptedUsers || []).map((m) => ({
      userId: m.userId,
      name: m.name,
      joinedAt: m.joinedAt,
      confirmed: m.confirmed,
    }));
  }
  plain.isPoster = isPoster;
  plain.isAccepted = isAccepted;
  plain.contactUnlocked = canSeePrivate;
  return plain;
}
// ===== FEATURE: MM controller helpers - END =====
