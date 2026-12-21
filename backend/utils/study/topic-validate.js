// This helper validates Study topic update payloads and scopes private escrow/dispute visibility.
import { CATEGORIES, URGENCIES } from "../../config/study/constants.js";

const EDITABLE_FIELDS = ["title", "description", "course", "category", "tags", "urgency", "attachments", "anonymous", "budget", "minTrust"];

// Splits comma-separated text into a trimmed array.
export function toList(value) {
  return String(value || "").split(",").map((item) => item.trim()).filter(Boolean);
}

// ===== FEATURE: Study topic privacy and update validation - START =====
// Checks whether a viewer may read private escrow and dispute fields for a topic.
export function canViewPrivateTopicMeta(topic, viewer) {
  if (!topic || !viewer) return false;
  const viewerId = String(viewer.id || viewer._id || "");
  const authorId = String(topic.author?._id || topic.author || "");
  if (viewerId && viewerId === authorId) return true;
  if (viewer.role === "campus_admin" || viewer.role === "moderator") return true;
  if (viewer.role === "admin" && viewer.section === "study") return true;
  return (topic.selectedHelpers || []).some((h) => String(h?._id || h) === viewerId);
}

// Validates partial updates on PUT /api/study/topics/:id and returns { error } or { data }.
export function validateTopicUpdate(topic, updates = {}) {
  const data = {};
  EDITABLE_FIELDS.forEach((field) => {
    if (updates[field] !== undefined) data[field] = updates[field];
  });
  if (data.title !== undefined) {
    data.title = typeof data.title === "string" ? data.title.trim() : "";
    if (!data.title || data.title.length > 120) return { error: "Title must be 1 to 120 characters" };
  }
  if (data.description !== undefined) {
    data.description = typeof data.description === "string" ? data.description.trim() : "";
    if (!data.description) return { error: "Description cannot be empty" };
  }
  if (data.course !== undefined) {
    data.course = typeof data.course === "string" ? data.course.trim().toUpperCase() : "";
    if (!data.course) return { error: "Course cannot be empty" };
  }
  if (data.category !== undefined && !CATEGORIES.includes(data.category)) return { error: `Category must be one of: ${CATEGORIES.join(", ")}` };
  if (data.urgency !== undefined && !URGENCIES.includes(data.urgency)) return { error: `Urgency must be one of: ${URGENCIES.join(", ")}` };
  if (data.tags !== undefined) data.tags = Array.isArray(data.tags) ? data.tags : toList(data.tags);
  if (data.attachments !== undefined) {
    if (!Array.isArray(data.attachments)) return { error: "Attachments must be an array" };
    const bad = data.attachments.some((a) => !a || typeof a.url !== "string" || !/^https?:\/\//i.test(a.url.trim()));
    if (bad) return { error: "Each attachment must have an http:// or https:// url" };
  }
  if (data.minTrust !== undefined) {
    const val = Number(data.minTrust);
    if (!Number.isFinite(val) || val < 0 || val > 100) return { error: "Minimum trust must be between 0 and 100" };
    data.minTrust = topic.requestType === "Paid" ? val : 0;
  }
  if (topic.requestType === "Paid" && data.budget !== undefined) {
    const val = Number(data.budget);
    if (!Number.isFinite(val) || val <= 0) return { error: "A paid request needs a budget greater than 0" };
    data.budget = val;
  }
  return { data };
}
// ===== FEATURE: Study topic privacy and update validation - END =====
