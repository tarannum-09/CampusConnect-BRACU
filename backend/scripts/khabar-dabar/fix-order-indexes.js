// This one-time repair replaces the old pickupToken index without changing or deleting any orders.
// ===== FEATURE: Repair the KD order pickup-token index - START =====
import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../../config/db.js";
import { KdOrder } from "../../models/khabar-dabar/order.model.js";

try {
  await connectDB();
  const removedIndexes = await KdOrder.syncIndexes();
  const currentIndexes = await KdOrder.collection.indexes();
  console.log("Synced indexes for kd_orders only; no order documents were changed.");
  console.log(`Removed outdated indexes: ${removedIndexes.length ? removedIndexes.join(", ") : "none"}`);
  console.log(`Current kd_orders indexes: ${currentIndexes.map((index) => index.name).join(", ")}`);
  const pickupTokenIndex = currentIndexes.find((index) => index.key.pickupToken === 1);
  console.log(`Pickup-token index definition: ${JSON.stringify(pickupTokenIndex)}`);
} catch (error) {
  console.error("Could not sync kd_orders indexes:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
// ===== FEATURE: Repair the KD order pickup-token index - END =====
