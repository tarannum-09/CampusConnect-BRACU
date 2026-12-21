// This controller manages Mates & Mobility student profiles and campus area coordinates.
import { MM_AREAS, MM_GENDERS } from "../../config/mates-mobility/constants.js";
import { MmPost } from "../../models/mates-mobility/post.model.js";
import { MmProfile } from "../../models/mates-mobility/profile.model.js";
import { MmRating } from "../../models/mates-mobility/rating.model.js";
import { cleanText } from "./helpers.js";

// ===== FEATURE: MM areas and user profiles - START =====
// This function returns known Dhaka/BRACU area coordinates for map and distance filters.
export async function getAreas(req, res) {
  res.json(MM_AREAS);
}

// This function returns or creates the logged-in user's Mates & Mobility profile.
export async function getMyProfile(req, res) {
  let profile = await MmProfile.findOne({ userId: req.user.id });
  if (!profile) {
    profile = await MmProfile.create({
      userId: req.user.id,
      name: req.user.name || "CampusConnect User",
      email: req.user.email || "",
    });
  }
  res.json(profile);
}

// This function updates the logged-in user's preferences, habits, and contact details.
export async function saveMyProfile(req, res) {
  const gender = req.body?.gender || "Any";
  if (!MM_GENDERS.includes(gender)) {
    return res.status(400).json({ message: `Gender must be one of: ${MM_GENDERS.join(", ")}` });
  }

  const maxBudget = Number(req.body?.maxBudget ?? 0);
  if (!Number.isFinite(maxBudget) || maxBudget < 0) {
    return res.status(400).json({ message: "Max budget must be a non-negative number" });
  }

  const updates = {
    name: cleanText(req.body?.name) || req.user.name,
    email: req.user.email || "",
    gender,
    department: cleanText(req.body?.department),
    preferredArea: cleanText(req.body?.preferredArea) || "BRACU Merul Badda",
    maxBudget,
    preferredTime: cleanText(req.body?.preferredTime),
    habits: {
      smoking: cleanText(req.body?.habits?.smoking) || "Non-smoker",
      sleepSchedule: cleanText(req.body?.habits?.sleepSchedule) || "Flexible",
      cleanliness: cleanText(req.body?.habits?.cleanliness) || "Moderate",
    },
    contactPhone: cleanText(req.body?.contactPhone),
    contactNote: cleanText(req.body?.contactNote),
  };

  const profile = await MmProfile.findOneAndUpdate(
    { userId: req.user.id },
    { $set: updates },
    { upsert: true, returnDocument: "after", runValidators: true }
  );
  res.json({ message: "Profile saved", profile });
}

// This function returns a user's public profile and average rating summary.
export async function getPublicProfile(req, res) {
  const [profile, ratings, samplePost] = await Promise.all([
    MmProfile.findOne({ userId: req.params.userId }),
    MmRating.find({ rateeId: req.params.userId }).sort({ createdAt: -1 }).limit(10),
    MmPost.findOne({ posterId: req.params.userId }).select("posterName area department"),
  ]);
  if (!profile && ratings.length === 0 && !samplePost) {
    return res.status(404).json({ message: "Profile not found" });
  }
  res.json({
    userId: req.params.userId,
    name: profile?.name || samplePost?.posterName || ratings[0]?.rateeName || "Student",
    department: profile?.department || samplePost?.department || "",
    preferredArea: profile?.preferredArea || samplePost?.area || "",
    avgRating: profile?.avgRating || 0,
    ratingCount: profile?.ratingCount || 0,
    recentRatings: ratings,
  });
}
// ===== FEATURE: MM areas and user profiles - END =====
