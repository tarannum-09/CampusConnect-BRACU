// Fills the Business Section with demo businesses, products, orders, reviews and inquiries.
// Run from the backend folder:
//   node sections/business/scripts/seed-demo.js your-login-email@g.bracu.ac.bd   (add demo data)
//   node sections/business/scripts/seed-demo.js --update your-login-email           (new photos + your 5 shops, for data seeded earlier)
// The email is optional: with it, five demo businesses belong to you so My Business and Analytics have data.
import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../../../config/db.js";
import { seedBzDemoData, updateDemoData } from "../models/seed.js";

const argument = process.argv[2] || "";
const email = process.argv[3] || "";

try {
  await connectDB();
  if (argument === "--update") {
    console.log(await updateDemoData(email));
  } else {
    const result = await seedBzDemoData(argument);
    console.log(result.message);
  }
} catch (error) {
  console.error("Business demo seed failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
