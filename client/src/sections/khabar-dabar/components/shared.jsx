// This file loads KD menu data and draws the KD logo and common display pieces.
import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import logo from "../../../assets/logo.png";

// Loads menu + categories. `poll` keeps the student availability board fresh.
// ===== FEATURE: KD active meal hours - START =====
export function useMenu(poll = 0) {
  const [state, setState] = useState({ foods: [], categories: [], mealHours: [], loading: true, error: "" });

  const load = useCallback(async () => {
    try {
      const [foods, categories, schedule] = await Promise.all([api.foods(), api.categories(), api.menuHours()]);
      setState({ foods, categories, mealHours: schedule.activeHours, loading: false, error: "" });
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: e.message }));
    }
  }, []);

  useEffect(() => {
    load();
    if (!poll) return;
    const t = setInterval(load, poll);
    return () => clearInterval(t);
  }, [load, poll]);

  return { ...state, reload: load };
}
// ===== FEATURE: KD active meal hours - END =====

export const tk = (n) => `${n} Tk`;

const STATUS_STYLE = {
  "Pending Payment": "bg-amber-50 text-amber-900",
  Confirmed: "bg-blue-50 text-blue-800",
  Preparing: "bg-amber-50 text-amber-900",
  Ready: "bg-kd-green-tint text-kd-green-deep",
  Completed: "bg-neutral-100 text-kd-mute",
};
export const StatusBadge = ({ status }) => (
  <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLE[status]}`}>{status}</span>
);

export const prettyDate = (d) => new Date(`${d}T00:00`).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
export const prettyTime = (t) => new Date(`2000-01-01T${t}`).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
const EMOJI = { Breakfast: "🍳", Lunch: "🍛", "Kebab/Snack": "🍢" };

export function FoodImage({ food, className = "" }) {
  return food.image ? (
    <img src={food.image} alt={food.name} loading="lazy" className={`object-cover ${className}`} />
  ) : (
    <div aria-hidden="true" className={`grid place-items-center bg-kd-green-tint text-3xl ${className}`}>
      {EMOJI[food.category]}
    </div>
  );
}

export function PinIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="currentColor">
      <path d="M10 1.5a6 6 0 0 0-6 6c0 4.2 5.2 10.4 5.4 10.6a.8.8 0 0 0 1.2 0C10.8 17.9 16 11.7 16 7.5a6 6 0 0 0-6-6Zm0 8.2a2.2 2.2 0 1 1 0-4.4 2.2 2.2 0 0 1 0 4.4Z" />
    </svg>
  );
}

export function Logo({ className = "h-12 w-12" }) {
  return <img src={logo} alt="Khabar Dabar" className={className} />;
}

export function Message({ children, tone = "error", onRetry }) {
  const cls = tone === "error" ? "bg-red-50 text-kd-red-deep" : "bg-kd-green-tint text-kd-green-deep";
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-xl px-4 py-3 text-sm ${cls}`}>
      {children}
      {onRetry && <button onClick={onRetry} className="ml-3 font-semibold underline">Try again</button>}
    </div>
  );
}
