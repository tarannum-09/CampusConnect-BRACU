// This controller validates, lists, filters, creates, edits, closes, and deletes mate posts.
import {
  MM_CATEGORIES,
  MM_GENDERS,
  computeMatchScore,
  findAreaCoords,
  kmBetween,
} from "../../config/mates-mobility/constants.js";
import { MmJoinRequest } from "../../models/mates-mobility/join-request.model.js";
import { MmPost } from "../../models/mates-mobility/post.model.js";
import { MmProfile } from "../../models/mates-mobility/profile.model.js";
import { checkNotSuspended, cleanText, formatPostForViewer, isAdminUser, isValidId } from "./helpers.js";

// ===== FEATURE: MM post validation helper - START =====
// This function validates and cleans mate request fields before saving.
function parsePostInput(body = {}) {
  const category = cleanText(body.category);
  const title = cleanText(body.title);
  const purpose = cleanText(body.purpose);
  const area = cleanText(body.area);
  const eventDate = cleanText(body.eventDate);
  const eventTime = cleanText(body.eventTime);
  const seatsNeeded = Number(body.seatsNeeded);
  const budget = Number(body.budget ?? 0);
  const genderPreference = cleanText(body.genderPreference) || "Any";

  if (!MM_CATEGORIES.includes(category)) {
    return { error: `Category must be one of: ${MM_CATEGORIES.join(", ")}` };
  }
  if (!title || !purpose || !area || !eventDate || !eventTime) {
    return { error: "Title, purpose, area, date, and time are required" };
  }
  if (!Number.isInteger(seatsNeeded) || seatsNeeded < 1 || seatsNeeded > 20) {
    return { error: "Number of mates needed must be an integer between 1 and 20" };
  }
  if (!Number.isFinite(budget) || budget < 0) {
    return { error: "Budget must be a non-negative number" };
  }
  if (!MM_GENDERS.includes(genderPreference)) {
    return { error: `Gender preference must be one of: ${MM_GENDERS.join(", ")}` };
  }

  const areaCoords = findAreaCoords(area);
  const lat = Number.isFinite(Number(body.lat)) && body.lat !== "" ? Number(body.lat) : areaCoords?.lat ?? 23.7726;
  const lng = Number.isFinite(Number(body.lng)) && body.lng !== "" ? Number(body.lng) : areaCoords?.lng ?? 90.4253;
  const expiresAt = body.expiresAt ? new Date(body.expiresAt) : new Date(`${eventDate}T23:59:59+06:00`);
  if (Number.isNaN(expiresAt.getTime())) return { error: "Invalid expiry date" };

  return {
    data: {
      category,
      title,
      purpose,
      area,
      pickupPlace: cleanText(body.pickupPlace),
      destinationPlace: cleanText(body.destinationPlace),
      lat,
      lng,
      eventDate,
      eventTime,
      expiresAt,
      seatsNeeded,
      genderPreference,
      department: cleanText(body.department),
      budget: category === "Roommate" ? 0 : budget,
      habits: {
        smoking: cleanText(body.habits?.smoking) || "Any",
        sleepSchedule: cleanText(body.habits?.sleepSchedule) || "Flexible",
        cleanliness: cleanText(body.habits?.cleanliness) || "Moderate",
        notes: cleanText(body.habits?.notes),
      },
      companionsNote: cleanText(body.companionsNote),
      contactPhone: cleanText(body.contactPhone),
      contactNote: cleanText(body.contactNote),
    },
  };
}
// ===== FEATURE: MM post validation helper - END =====

// ===== FEATURE: MM post creation and listing - START =====
// This function creates a new Mates & Mobility post for the logged-in user.
export async function createPost(req, res) {
  const suspended = await checkNotSuspended(req.user.id);
  if (suspended) return res.status(403).json({ message: suspended });

  const { error, data } = parsePostInput(req.body);
  if (error) return res.status(400).json({ message: error });
  if (data.expiresAt < new Date()) {
    return res.status(400).json({ message: "Event date cannot be in the past" });
  }

  const post = await MmPost.create({
    ...data,
    posterId: req.user.id,
    posterName: req.user.name || "Student",
    posterEmail: req.user.email || "",
    posterTag: req.user.tag || "student",
    seatsLeft: data.seatsNeeded,
    status: "Open",
  });
  res.status(201).json({ message: "Mate request posted", post: formatPostForViewer(post, req.user.id) });
}

// This function lists active mate posts with filters, distance, and rule-based match scores.
export async function getPosts(req, res) {
  const { category, date, area, maxBudget, minSeats, q, userArea, userLat, userLng, scope } = req.query;
  const filter = {};
  const now = new Date();

  if (scope === "admin") {
    if (!isAdminUser(req.user)) return res.status(403).json({ message: "Admin access required" });
    filter.status = { $ne: "Removed" };
  } else if (scope === "mine") {
    filter.posterId = req.user.id;
    filter.status = { $ne: "Removed" };
  } else if (scope === "joined") {
    filter["acceptedUsers.userId"] = req.user.id;
    filter.status = { $ne: "Removed" };
  } else {
    filter.status = "Open";
    filter.expiresAt = { $gte: now };
  }

  if (category) {
    if (!MM_CATEGORIES.includes(category)) return res.status(400).json({ message: "Invalid category" });
    filter.category = category;
  }
  if (date) filter.eventDate = String(date);
  if (area) filter.area = new RegExp(String(area).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  if (maxBudget !== undefined && maxBudget !== "") filter.budget = { $lte: Number(maxBudget) };
  if (minSeats !== undefined && minSeats !== "") filter.seatsLeft = { $gte: Number(minSeats) };
  if (q) {
    const rx = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ title: rx }, { purpose: rx }, { area: rx }, { destinationPlace: rx }];
  }

  const [posts, profile] = await Promise.all([
    MmPost.find(filter).sort({ createdAt: -1 }),
    MmProfile.findOne({ userId: req.user.id }),
  ]);

  const origin =
    Number.isFinite(Number(userLat)) && Number.isFinite(Number(userLng))
      ? { lat: Number(userLat), lng: Number(userLng) }
      : findAreaCoords(userArea || profile?.preferredArea || "BRACU Merul Badda");

  const posterIds = [...new Set(posts.map((p) => p.posterId))];
  const posterProfiles = await MmProfile.find({ userId: { $in: posterIds } });
  const ratingMap = new Map(posterProfiles.map((p) => [p.userId, { avgRating: p.avgRating, ratingCount: p.ratingCount }]));

  const items = posts.map((post) => {
    const plain = formatPostForViewer(post, req.user.id);
    const match = computeMatchScore(profile, plain);
    plain.matchScore = match.score;
    plain.matchReasons = match.reasons;
    plain.distanceKm = origin ? kmBetween(origin.lat, origin.lng, plain.lat, plain.lng) : null;
    plain.posterRating = ratingMap.get(plain.posterId) || { avgRating: 0, ratingCount: 0 };
    return plain;
  });

  if (!scope) {
    items.sort((a, b) => b.matchScore - a.matchScore);
  }

  res.json(items);
}

// This function returns one mate post along with the viewer's match score and join status.
export async function getPostById(req, res) {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: "Post not found" });
  const post = await MmPost.findById(req.params.id);
  if (!post || post.status === "Removed") return res.status(404).json({ message: "Post not found" });

  const [profile, myJoin, posterProfile] = await Promise.all([
    MmProfile.findOne({ userId: req.user.id }),
    MmJoinRequest.findOne({ postId: post._id, requesterId: req.user.id }),
    MmProfile.findOne({ userId: post.posterId }),
  ]);

  const plain = formatPostForViewer(post, req.user.id);
  const match = computeMatchScore(profile, plain);
  plain.matchScore = match.score;
  plain.matchReasons = match.reasons;
  plain.myJoinRequest = myJoin || null;
  plain.posterRating = posterProfile
    ? { avgRating: posterProfile.avgRating, ratingCount: posterProfile.ratingCount }
    : { avgRating: 0, ratingCount: 0 };
  res.json(plain);
}
// ===== FEATURE: MM post creation and listing - END =====

// ===== FEATURE: MM post edit, close, and delete - START =====
// This function lets the poster edit their own mate request and updates seat count safely.
export async function updatePost(req, res) {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: "Post not found" });
  const post = await MmPost.findById(req.params.id);
  if (!post || post.status === "Removed") return res.status(404).json({ message: "Post not found" });
  if (post.posterId !== req.user.id) return res.status(403).json({ message: "Only the poster can edit this post" });
  if (post.status === "Completed") return res.status(400).json({ message: "Completed posts cannot be edited" });

  const { error, data } = parsePostInput(req.body);
  if (error) return res.status(400).json({ message: error });
  if (data.expiresAt < new Date()) {
    return res.status(400).json({ message: "Event date cannot be in the past" });
  }
  if (data.seatsNeeded < post.acceptedUsers.length) {
    return res.status(400).json({ message: `Seats needed cannot be less than ${post.acceptedUsers.length} already accepted mates` });
  }

  Object.assign(post, data);
  post.seatsLeft = data.seatsNeeded - post.acceptedUsers.length;
  if (post.status !== "Closed") {
    post.status = post.seatsLeft === 0 ? "Full" : "Open";
  }
  await post.save();
  res.json({ message: "Post updated", post: formatPostForViewer(post, req.user.id) });
}

// This function lets the poster close their own post so it leaves active listings.
export async function closePost(req, res) {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: "Post not found" });
  const post = await MmPost.findById(req.params.id);
  if (!post || post.status === "Removed") return res.status(404).json({ message: "Post not found" });
  if (post.posterId !== req.user.id) return res.status(403).json({ message: "Only the poster can close this post" });

  post.status = "Closed";
  await post.save();
  res.json({ message: "Post closed", post: formatPostForViewer(post, req.user.id) });
}

// This function lets the poster delete their own post and its join requests.
export async function deletePost(req, res) {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: "Post not found" });
  const post = await MmPost.findById(req.params.id);
  if (!post) return res.status(404).json({ message: "Post not found" });
  if (post.posterId !== req.user.id) return res.status(403).json({ message: "Only the poster can delete this post" });

  await MmJoinRequest.deleteMany({ postId: post._id });
  await post.deleteOne();
  res.json({ message: "Post deleted" });
}
// ===== FEATURE: MM post edit, close, and delete - END =====
