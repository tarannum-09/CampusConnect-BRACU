// This file stores Study Section constants and trust-score label boundaries.

// ===== FEATURE: Study Section constants - START =====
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
export const REQUEST_TYPES = ["Unpaid", "Paid"];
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

export const TRUST_RANGES = {
  New: "0-24",
  Building: "25-49",
  Trusted: "50-79",
  "Highly Trusted": "80-100",
};

export const BEST_ANSWER_POINTS = 15;
export const REVEAL_RATINGS_AFTER_MS = 7 * 24 * 60 * 60 * 1000;
// ===== FEATURE: Study Section constants - END =====
