// This helper formats Study Section topics and hides anonymous authors from non-moderators.
import { publicUser } from "./profile.js";

// ===== FEATURE: Study Section topic serialization - START =====
// Serializes one StTopic and applies moderator-only visibility for anonymous topics.
export function serializeTopic(topic, viewer, profileMap = new Map(), viewerProfile = null) {
  const data = topic.toObject ? topic.toObject() : { ...topic };
  const authorId = String(data.author?._id || data.author);
  const viewerId = String(viewer?.id || viewer?._id || "");
  const isOwner = Boolean(viewerId && viewerId === authorId);
  const isModerator = Boolean(viewer && ["admin", "campus_admin", "moderator"].includes(viewer.role));

  if (data.anonymous && !isOwner && !isModerator) {
    data.author = { name: "Anonymous" };
  } else {
    data.author = publicUser(data.author, profileMap.get(authorId));
    if (data.anonymous && isOwner && data.author && typeof data.author === "object") {
      data.author.visibility = "You · hidden from everyone except moderators";
    }
  }

  if (Array.isArray(data.selectedHelpers)) {
    data.selectedHelpers = data.selectedHelpers.map((helper) => publicUser(helper, profileMap.get(String(helper?._id || helper))));
  }
  if (data.claimedBy && data.claimedBy._id) {
    data.claimedBy = publicUser(data.claimedBy, profileMap.get(String(data.claimedBy._id)));
  }
  if (viewerProfile) {
    const bookmarks = viewerProfile.bookmarks || [];
    data.isBookmarked = bookmarks.some((id) => String(id) === String(data._id));
  }
  return data;
}
// ===== FEATURE: Study Section topic serialization - END =====
