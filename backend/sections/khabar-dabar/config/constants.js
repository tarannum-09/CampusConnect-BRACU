// This file lists the Khabar Dabar menu rules used by every KD screen and API check.

// ===== FEATURE: KD categories, meal hours, and order rules - START =====
// Exactly three categories (matches the Figma tabs: Breakfast / Lunch / Kebab-Snack).
export const CATEGORIES = ["Breakfast", "Lunch", "Kebab/Snack"];

// Keep all meals open until an admin saves a daily schedule.
export const DEFAULT_MEAL_HOURS = CATEGORIES.map((category) => ({
  category,
  startTime: "00:00",
  endTime: "23:59",
}));

export const DEFAULT_SHARED_MEAL_HOURS = { startTime: "00:00", endTime: "23:59" };

// This function matches saved category text despite legacy casing or outer spaces.
export function normalizeMealCategory(category) {
  if (typeof category !== "string") return "";
  const normalized = category.trim().toLowerCase();
  return CATEGORIES.find((item) => item.toLowerCase() === normalized) || "";
}

// These are the two pickup pillars used for new orders.
export const STATIONS = ["Pillar 6", "Pillar 12"];

export const ORDER_STATUSES = ["Pending Payment", "Confirmed", "Preparing", "Ready", "Completed"];

// This function returns the current minute in Bangladesh time.
function currentBangladeshMinute(now = new Date()) {
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).format(now);
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

// This function checks same-day and overnight windows using Bangladesh time.
export function isMealOpen(hours, now = new Date()) {
  const [startHour, startMinute] = hours.startTime.split(":").map(Number);
  const [endHour, endMinute] = hours.endTime.split(":").map(Number);
  const start = startHour * 60 + startMinute;
  const end = endHour * 60 + endMinute;
  const current = currentBangladeshMinute(now);
  if (start === end) return false;
  if (start < end) return current >= start && current <= end;
  return current >= start || current <= end;
}

// This function adds the current open/closed state to all three configured meal windows.
export function getCurrentMealHours(savedHours = DEFAULT_MEAL_HOURS, now = new Date()) {
  return CATEGORIES.map((category) => {
    const saved = savedHours.find((meal) => meal.category === category);
    const hours = saved || DEFAULT_MEAL_HOURS.find((meal) => meal.category === category);
    // Copy fields explicitly because Mongoose subdocuments do not spread like plain objects.
    return {
      category,
      startTime: hours.startTime,
      endTime: hours.endTime,
      isOpen: isMealOpen(hours, now),
    };
  });
}

// This function returns the meal windows currently selected by the admin.
export function getActiveMealHours(schedule, now = new Date()) {
  if (schedule?.mode !== "shared") {
    return getCurrentMealHours(schedule?.meals || DEFAULT_MEAL_HOURS, now);
  }
  const savedHours = schedule.sharedHours || DEFAULT_SHARED_MEAL_HOURS;
  const sharedHours = { startTime: savedHours.startTime, endTime: savedHours.endTime };
  const meals = CATEGORIES.map((category) => ({ category, ...sharedHours }));
  return getCurrentMealHours(meals, now);
}

// This function adds the current status to the shared all-meal window.
export function getCurrentSharedMealHours(hours = DEFAULT_SHARED_MEAL_HOURS, now = new Date()) {
  const startTime = hours.startTime;
  const endTime = hours.endTime;
  return { startTime, endTime, isOpen: isMealOpen({ startTime, endTime }, now) };
}

// This function explains closed meals and foods with an unsupported saved category.
export function mealAvailabilityMessage(hours, food) {
  if (!hours) {
    const category = food.category || "missing";
    return `${food.name || "This food item"} has unsupported category "${category}". Ask the KD admin to set it to ${CATEGORIES.join(", ")}.`;
  }
  return `${hours.category} hours are closed (${hours.startTime}-${hours.endTime} Bangladesh time)`;
}
// ===== FEATURE: KD categories, meal hours, and order rules - END =====
