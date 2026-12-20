// Fixed lists and shared Tailwind class names for the Business Section screens.

// Order statuses in the order they happen (cancelled is shown separately).
export const ORDER_STEPS = ["pending", "accepted", "ready", "completed"];

// Which buttons the owner sees for each status, and the status each one sets.
export const OWNER_ACTIONS = {
  pending: [{ label: "Accept", status: "accepted" }, { label: "Cancel", status: "cancelled" }],
  accepted: [{ label: "Mark Ready", status: "ready" }, { label: "Cancel", status: "cancelled" }],
  ready: [{ label: "Complete", status: "completed" }, { label: "Cancel", status: "cancelled" }],
};

// Colour of each status badge.
export const STATUS_COLORS = {
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-700",
  accepted: "bg-blue-100 text-blue-800",
  ready: "bg-purple-100 text-purple-800",
  completed: "bg-green-100 text-green-800",
  cancelled: "bg-stone-200 text-stone-700",
  open: "bg-blue-100 text-blue-800",
  closed: "bg-stone-200 text-stone-700",
};

// How often order screens refresh themselves, so status looks live.
export const ORDER_REFRESH_MS = 15000;

// Re-used Tailwind classes so every screen looks the same.
export const ui = {
  card: "rounded-2xl border border-stone-200 bg-white p-4",
  input: "mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm",
  label: "block text-sm font-medium text-stone-700",
  button: "min-h-10 rounded-full border border-stone-300 px-4 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50",
  primary: "min-h-10 rounded-full bg-purple-700 px-4 text-sm font-semibold text-white hover:bg-purple-800 disabled:opacity-50",
  danger: "min-h-10 rounded-full border border-red-300 px-4 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50",
  muted: "text-sm text-stone-500",
};
