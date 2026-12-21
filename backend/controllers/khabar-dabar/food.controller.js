// This controller validates Khabar Dabar menu requests and sends data to KdFood.
import { CATEGORIES, STATIONS, getActiveMealHours } from "../../config/khabar-dabar/constants.js";
import mongoose from "mongoose";
import { KdFood } from "../../models/khabar-dabar/food.model.js";
import { KdMenuHours } from "../../models/khabar-dabar/menu-hours.model.js";

// ===== FEATURE: KD food menu management and availability - START =====
// Validates + cleans a food body. Returns { error } or { data }.
function parseFood(body = {}, { creating }) {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const image = typeof body.image === "string" ? body.image.trim() : "";
  const price = typeof body.price === "string" ? body.price.trim() : body.price;

  if (!name || price === undefined || price === null || price === "" || !body.category) {
    return { error: "Name, price and category are required" };
  }
  if (name.length > 80) return { error: "Name must be 80 characters or fewer" };
  if (description.length > 200) return { error: "Description must be 200 characters or fewer" };
  if (typeof price === "boolean" || !Number.isFinite(Number(price)) || Number(price) < 0) {
    return { error: "Price must be a valid non-negative number" };
  }
  if (!CATEGORIES.includes(body.category)) {
    return { error: `Invalid category. Use one of: ${CATEGORIES.join(", ")}` };
  }
  if (image && !/^https?:\/\//i.test(image)) {
    return { error: "Image must be a link starting with http:// or https://" };
  }
  if (body.available !== undefined && typeof body.available !== "boolean") {
    return { error: "Available must be true or false" };
  }

  const data = { name, description, price: Number(price), category: body.category, stations: [...STATIONS], image };
  if (creating) data.available = body.available ?? true;
  return { data };
}

const notFound = (res) => res.status(404).json({ message: "Food item not found" });
const badId = (req) => !mongoose.isValidObjectId(req.params.id);
const escapeRegex = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// POST /api/foods
export async function addFood(req, res) {
  const { error, data } = parseFood(req.body, { creating: true });
  if (error) return res.status(400).json({ message: error });
  res.status(201).json({ message: "Food item added successfully", food: await KdFood.create(data) });
}

// GET /api/foods?category=&station=&available=&q=   (station = items offered at that pillar)
export async function getFoods(req, res) {
  const { category, station, available, q } = req.query;

  if (category && !CATEGORIES.includes(category)) {
    return res.status(400).json({ message: `Invalid category. Use one of: ${CATEGORIES.join(", ")}` });
  }
  if (station && !STATIONS.includes(station)) {
    return res.status(400).json({ message: `Invalid station. Use one of: ${STATIONS.join(", ")}` });
  }

  const filter = {};
  if (category) filter.category = category;
  if (station) filter.stations = station; // matches when the pillar is in the item's list
  const isAdmin = ["admin", "campus_admin"].includes(req.user?.role);
  if (!isAdmin) {
    const schedule = await KdMenuHours.findById("daily");
    const openCategories = getActiveMealHours(schedule)
      .filter((meal) => meal.isOpen)
      .map((meal) => meal.category);
    if (category && !openCategories.includes(category)) return res.json([]);
    if (!category) filter.category = { $in: openCategories };
  }
  if (available !== undefined) filter.available = available === "true";
  if (q) {
    const rx = new RegExp(escapeRegex(String(q)), "i");
    filter.$or = [{ name: rx }, { description: rx }];
  }
  res.json(await KdFood.find(filter).sort({ createdAt: 1 }));
}

// GET /api/foods/:id
export async function getFood(req, res) {
  const food = badId(req) ? null : await KdFood.findById(req.params.id);
  return food ? res.json(food) : notFound(res);
}

// PUT /api/foods/:id  (availability has its own route)
export async function updateFood(req, res) {
  if (badId(req)) return notFound(res);
  const { error, data } = parseFood(req.body, { creating: false });
  if (error) return res.status(400).json({ message: error });
  const food = await KdFood.findByIdAndUpdate(req.params.id, data, { returnDocument: "after", runValidators: true });
  return food ? res.json({ message: "Food item updated successfully", food }) : notFound(res);
}

// DELETE /api/foods/:id
export async function deleteFood(req, res) {
  const food = badId(req) ? null : await KdFood.findByIdAndDelete(req.params.id);
  return food ? res.json({ message: "Food item deleted successfully", food }) : notFound(res);
}

// PATCH /api/foods/:id/availability
export async function setAvailability(req, res) {
  if (badId(req)) return notFound(res);
  if (typeof req.body.available !== "boolean") {
    return res.status(400).json({ message: "Available must be true or false" });
  }
  const food = await KdFood.findByIdAndUpdate(req.params.id, { available: req.body.available }, { returnDocument: "after" });
  return food ? res.json({ message: "Food availability updated", food }) : notFound(res);
}

// GET /api/categories -> all categories, including meals that are currently closed.
export function getCategories(req, res) {
  res.json(CATEGORIES);
}

// GET /api/stations -> the two pickup pillars with current menu counts.
export async function getStations(req, res) {
  const foods = await KdFood.find({}, "available");
  res.json(
    STATIONS.map((name) => {
      return { name, total: foods.length, available: foods.filter((food) => food.available).length };
    })
  );
}
// ===== FEATURE: KD food menu management and availability - END =====
