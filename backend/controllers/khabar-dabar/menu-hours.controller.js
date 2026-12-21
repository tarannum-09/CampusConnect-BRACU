// This controller reads and saves daily Khabar Dabar meal hours.
import {
  CATEGORIES,
  DEFAULT_MEAL_HOURS,
  DEFAULT_SHARED_MEAL_HOURS,
  getActiveMealHours,
  getCurrentMealHours,
  getCurrentSharedMealHours,
} from "../../config/khabar-dabar/constants.js";
import { KdMenuHours } from "../../models/khabar-dabar/menu-hours.model.js";

const SCHEDULE_ID = "daily";
const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

// ===== FEATURE: KD admin meal-hour settings - START =====
// This function returns both saved modes and the window currently used by students.
function menuHoursResponse(schedule) {
  const hours = getCurrentMealHours(schedule?.meals || DEFAULT_MEAL_HOURS);
  const sharedHours = getCurrentSharedMealHours(schedule?.sharedHours || DEFAULT_SHARED_MEAL_HOURS);
  const mode = schedule?.mode === "shared" ? "shared" : "individual";
  return { mode, hours, sharedHours, activeHours: getActiveMealHours(schedule) };
}

// This function gets the saved hours or the all-day defaults and reports current status.
export async function getMenuHours(req, res) {
  const schedule = await KdMenuHours.findById(SCHEDULE_ID);
  res.json(menuHoursResponse(schedule));
}

// This function checks that the admin sent one valid same-day window for each meal.
export function parseMealHours(hours) {
  if (!Array.isArray(hours) || hours.length !== CATEGORIES.length) {
    return { error: "Set a start and end time for all three meal categories" };
  }
  const meals = [];
  for (const meal of hours) {
    if (!meal || !CATEGORIES.includes(meal.category) || meals.some((saved) => saved.category === meal.category)) {
      return { error: "Each meal category must appear once" };
    }
    if (!TIME_PATTERN.test(meal.startTime) || !TIME_PATTERN.test(meal.endTime)) {
      return { error: "Use valid 24-hour times such as 08:00 or 16:30" };
    }
    if (meal.startTime >= meal.endTime) {
      return { error: `${meal.category} must start before it ends; overnight windows are not supported` };
    }
    meals.push({ category: meal.category, startTime: meal.startTime, endTime: meal.endTime });
  }
  return { meals: CATEGORIES.map((category) => meals.find((meal) => meal.category === category)) };
}

// This function checks one valid shared window for all three meals.
export function parseSharedMealHours(hours) {
  if (!hours || typeof hours !== "object" || Array.isArray(hours)) {
    return { error: "Set a start and end time for the shared meal window" };
  }
  if (!TIME_PATTERN.test(hours.startTime) || !TIME_PATTERN.test(hours.endTime)) {
    return { error: "Use valid 24-hour times such as 08:00 or 16:30" };
  }
  if (hours.startTime === hours.endTime) {
    return { error: "Shared start and end times must be different" };
  }
  return { sharedHours: { startTime: hours.startTime, endTime: hours.endTime } };
}

// This function saves the selected individual or shared meal window mode.
export async function updateMenuHours(req, res) {
  const mode = req.body?.mode;
  let meals;
  let sharedHours;
  if (mode === "individual") {
    const result = parseMealHours(req.body.hours);
    if (result.error) return res.status(400).json({ message: result.error });
    meals = result.meals;
  } else if (mode === "shared") {
    const result = parseSharedMealHours(req.body.sharedHours);
    if (result.error) return res.status(400).json({ message: result.error });
    sharedHours = result.sharedHours;
  } else {
    return res.status(400).json({ message: "Choose individual or shared meal hours" });
  }

  const currentSchedule = await KdMenuHours.findById(SCHEDULE_ID);
  const schedule = await KdMenuHours.findOneAndUpdate(
    { _id: SCHEDULE_ID },
    {
      $set: {
        mode,
        meals: meals || currentSchedule?.meals || DEFAULT_MEAL_HOURS,
        sharedHours: sharedHours || currentSchedule?.sharedHours || DEFAULT_SHARED_MEAL_HOURS,
      },
    },
    { upsert: true, returnDocument: "after", runValidators: true }
  );
  res.json({ message: "Meal hours saved", ...menuHoursResponse(schedule) });
}
// ===== FEATURE: KD admin meal-hour settings - END =====
