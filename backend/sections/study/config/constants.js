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
export const PAID_STATUSES = ["Open", "Assigned", "Funded", "Delivered", "Completed", "Disputed", "Refunded"];
export const ALL_STATUSES = [...new Set([...STATUSES, ...PAID_STATUSES])];
export const QUOTE_STATUSES = ["Pending", "Accepted", "Closed"];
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
export const TRANSACTION_TYPES = ["hold", "release", "commission", "refund"];
export const DEFAULT_COMMISSION_PERCENT = 10;
export const DEFAULT_AUTO_CONFIRM_HOURS = 72;
export const NOTIFICATION_TYPES = ["claim", "quote", "reply", "payment", "session", "reminder", "dispute"];
export const NOTIFICATION_CHANNELS = ["in_app", "sms"];
export const NOTIFICATION_STATUSES = ["sent", "failed", "skipped_disabled"];
export const DEFAULT_REMINDER_HOURS = 24;
// ===== FEATURE: Study Section constants - END =====
