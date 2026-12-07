// This helper loads or creates Study Section profiles linked to shared User accounts.
import { StProfile } from "../models/profile.model.js";
import { computeTrust } from "./trust.js";

// ===== FEATURE: Study Section profile lookup - START =====
// Finds an existing StProfile for userId or creates a default profile.
export async function getOrCreateProfile(userId) {
  let profile = await StProfile.findOne({ user: userId });
  if (!profile) {
    profile = await StProfile.create({ user: userId });
  }
  return profile;
}

// Loads a Map of userId -> StProfile for a list of users or IDs.
export async function getProfileMap(users) {
  const ids = [...new Set(users.filter(Boolean).map((user) => String(user._id || user)))];
  if (!ids.length) return new Map();
  const profiles = await StProfile.find({ user: { $in: ids } });
  return new Map(profiles.map((profile) => [String(profile.user), profile]));
}

// Formats a User and StProfile into public Study Section author/helper data.
export function publicUser(user, profile) {
  if (!user || !user._id) return user;
  const trust = computeTrust(profile);
  return {
    _id: user._id,
    name: user.name,
    department: profile?.department || "CSE",
    tag: user.tag || "student",
    trustScore: trust.score,
    trustLabel: trust.label,
  };
}
// ===== FEATURE: Study Section profile lookup - END =====
