// This file holds Study Section constants, formatting helpers, and shared Tailwind styles.
export const COURSES = [
  { code: "CSE221", name: "Algorithms" },
  { code: "CSE321", name: "Operating Systems" },
  { code: "CSE370", name: "Database Systems" },
  { code: "CSE471", name: "System Analysis" },
  { code: "EEE201", name: "Electrical Circuits" },
];

export const CATEGORIES = ["Exam prep", "Assignment", "Lab", "Concept", "Project", "Other"];
export const URGENCIES = ["No rush", "This week", "Due in 2 days", "Urgent"];
export const STATUSES = ["Open", "In progress", "Resolved", "Closed"];
export const PAID_STATUSES = ["Open", "Assigned", "Funded", "Delivered", "Completed", "Disputed", "Refunded"];
export const ALL_STATUSES = [...new Set([...STATUSES, ...PAID_STATUSES])];
export const RESOURCE_TYPES = ["Notes", "Past Question", "Slides", "Other"];
export const RATING_TAGS = [
  "Clear explanation",
  "Correct",
  "Fast reply",
  "Went beyond",
  "Patient",
  "Good resources",
  "Clear question",
  "Shared attempt",
];

export const stCard = "rounded-2xl border border-kd-line bg-white";
export const stInput =
  "w-full rounded-xl border border-kd-line bg-white px-3.5 py-2.5 text-sm text-kd-ink placeholder:text-kd-mute/70 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15";
export const stBtn =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed";
export const stBtnPrimary = `${stBtn} bg-indigo-600 text-white hover:bg-indigo-700`;
export const stBtnSun = `${stBtn} bg-amber-400 text-kd-ink hover:brightness-95`;
export const stBtnGhost = `${stBtn} border border-kd-line bg-white text-kd-ink hover:bg-neutral-50`;
export const stBtnSm = "px-3 py-1.5 text-xs rounded-lg";
export const stChip = "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap";

// Returns the course title for a course code.
export const courseName = (code) => COURSES.find((course) => course.code === code)?.name;

// Maps a 0-100 trust score to its display label.
export function trustLabel(score) {
  if (score >= 80) return "Highly Trusted";
  if (score >= 50) return "Trusted";
  if (score >= 25) return "Building";
  return "New";
}

// Extracts up to two uppercase initials from a display name.
export function initials(name = "") {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("") || "?";
}

// Formats a full name into first name and last initial.
export function shortName(name = "") {
  const [first, last] = name.split(/\s+/);
  return last ? `${first} ${last[0]}.` : first || "";
}

// Formats an ISO timestamp into a relative time string.
export function timeAgo(date) {
  if (!date) return "";
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return new Date(date).toLocaleDateString();
}

export const taka = (amount) => `৳${Number(amount || 0).toLocaleString("en-US")}`;
export const idOf = (value) => (value && typeof value === "object" ? String(value._id || value.id) : String(value || ""));
export const userIdOf = (user) => String(user?.id || user?._id || "");
export const isSelectedHelper = (topic, user) => Boolean(user && (topic?.selectedHelpers || []).some((h) => idOf(h) === userIdOf(user)));
export const isOwner = (topic, user) => Boolean(user && topic?.author && idOf(topic.author) === userIdOf(user));
export const isStudyOrCampusAdmin = (user) => user?.role === "campus_admin" || (user?.role === "admin" && user?.section === "study");

// Splits comma-separated text into non-empty trimmed items.
export function splitList(text) {
  return String(text || "").split(",").map((item) => item.trim()).filter(Boolean);
}

// Parses a hash route such as "#/topics/123?tab=mine" into path and query.
export function parseHashRoute(rawHash) {
  const clean = (rawHash || "").replace(/^#/, "") || "/";
  const [pathPart, queryPart = ""] = clean.split("?");
  return { path: pathPart || "/", query: new URLSearchParams(queryPart) };
}

// Builds a hash link string from a path and URLSearchParams.
export function studyHref(path, params) {
  if (!params) return `#${path}`;
  const qs = params.toString();
  return qs ? `#${path}?${qs}` : `#${path}`;
}
