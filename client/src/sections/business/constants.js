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
  pending: "bg-amber-50 text-amber-800",
  approved: "bg-emerald-50 text-emerald-800",
  rejected: "bg-red-50 text-red-700",
  accepted: "bg-sky-50 text-sky-800",
  ready: "bg-orange-50 text-orange-800",
  completed: "bg-emerald-50 text-emerald-800",
  cancelled: "bg-stone-100 text-stone-600",
  open: "bg-sky-50 text-sky-800",
  closed: "bg-stone-100 text-stone-600",
};

// How often order screens refresh themselves, so status looks live.
export const ORDER_REFRESH_MS = 15000;

// Re-used Tailwind classes so every screen looks the same (warm cream + clay accent).
export const ui = {
  page: "min-h-screen bg-[#faf6f1] text-stone-800",
  heading: "font-serif text-stone-900",
  card: "rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(60,40,20,0.04),0_8px_24px_rgba(60,40,20,0.06)]",
  input: "mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm focus:border-stone-400 focus:bg-white focus:outline-none",
  label: "block text-sm text-stone-600",
  button: "min-h-10 rounded-full bg-stone-100 px-4 text-sm font-medium text-stone-800 hover:bg-stone-200 disabled:opacity-50",
  primary: "min-h-10 rounded-full bg-[#b5482f] px-5 text-sm font-medium text-white hover:bg-[#9a3c26] disabled:opacity-50",
  danger: "min-h-10 rounded-full bg-red-50 px-4 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-50",
  muted: "text-sm text-stone-500",
  chip: "shrink-0 rounded-full px-4 py-2 text-sm",
};

// Accent colours used by the charts.
export const CHART_COLORS = { main: "#b5482f", soft: "rgba(181,72,47,0.15)", second: "#7c8b6f" };
