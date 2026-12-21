// This file sends Khabar Dabar menu URLs to their KD controllers.
import { Router } from "express";
import { asyncHandler, requireKhabarDabarAdmin } from "../../middleware/index.js";
import { requireLogin } from "../../middleware/auth.middleware.js";
import * as food from "../../controllers/khabar-dabar/food.controller.js";
import * as menuHours from "../../controllers/khabar-dabar/menu-hours.controller.js";

const router = Router();

// Student + Admin (read)
// ===== FEATURE: KD menu and meal-hours routes - START =====
router.get("/foods", requireLogin, asyncHandler(food.getFoods));
router.get("/foods/:id", requireLogin, asyncHandler(food.getFood));
router.get("/stations", requireLogin, asyncHandler(food.getStations));
router.get("/categories", requireLogin, asyncHandler(food.getCategories));
router.get("/menu-hours", requireLogin, asyncHandler(menuHours.getMenuHours));
// ===== FEATURE: KD menu and meal-hours routes - END =====

// Admin (write)
// ===== FEATURE: KD menu and meal-hours management routes - START =====
router.post("/foods", requireKhabarDabarAdmin, asyncHandler(food.addFood));
router.put("/foods/:id", requireKhabarDabarAdmin, asyncHandler(food.updateFood));
router.delete("/foods/:id", requireKhabarDabarAdmin, asyncHandler(food.deleteFood));
router.patch("/foods/:id/availability", requireKhabarDabarAdmin, asyncHandler(food.setAvailability));
router.put("/menu-hours", requireKhabarDabarAdmin, asyncHandler(menuHours.updateMenuHours));
// ===== FEATURE: KD menu and meal-hours management routes - END =====

export default router;
