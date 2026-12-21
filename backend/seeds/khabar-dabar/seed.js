// This optional seed adds demo KD food only when SEED_KD is true and kd_foods is empty.
// ===== FEATURE: KD demo menu seed - START =====
import { STATIONS } from "../../config/khabar-dabar/constants.js";
import { KdFood } from "../../models/khabar-dabar/food.model.js";

// Demo menu from the Figma screens. Runs only when SEED_KD=true AND the kd_foods collection is empty.
const demo = [
  ["Fried Rice", "Egg fried rice with vegetables", 65, "Lunch"],
  ["Chicken Curry", "Home-style chicken curry", 80, "Lunch"],
  ["Beef Curry", "Slow-cooked beef curry", 80, "Lunch"],
  ["Vegetable Curry", "Seasonal mixed vegetables", 40, "Lunch"],
  ["Plain Polao", "Fragrant polao rice", 70, "Lunch"],
  ["Chowmein", "Stir-fried noodles", 65, "Lunch"],
  ["Penne Pasta", "Creamy penne pasta", 80, "Lunch"],
  ["Paratha & Egg", "Two parathas with an omelette", 45, "Breakfast"],
  ["Chicken Sandwich", "Grilled chicken sandwich", 120, "Breakfast"],
  ["Fried Chicken", "Crispy fried chicken", 75, "Kebab/Snack"],
  ["Malai Kebab", "Creamy chicken malai kebab", 150, "Kebab/Snack"],
  ["Tangri Kebab", "Charcoal-grilled drumsticks", 150, "Kebab/Snack"],
  ["Grilled Chicken", "Marinated grilled chicken", 180, "Kebab/Snack"],
];

export async function seedKdDemoMenu() {
  if ((await KdFood.countDocuments()) > 0) return;
  await KdFood.insertMany(
    demo.map(([name, description, price, category], i) => ({
      name, description, price, category,
      stations: [...STATIONS],
      available: i !== 3, // Vegetable Curry starts out of stock so you can see that state
    }))
  );
  console.log(`Seeded ${demo.length} demo food items`);
}
// ===== FEATURE: KD demo menu seed - END =====
