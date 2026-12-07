import "dotenv/config"; // must stay first: loads .env before anything reads process.env
import express from "express";
import connectDB from "./config/db.js";
import { cors, notFound, errorHandler } from "./middleware/index.js";
import khabarDabarRouter from "./sections/khabar-dabar/index.js";
import { seedKdDemoMenu } from "./sections/khabar-dabar/models/seed.js";
import studyRouter from "./sections/study/index.js";
import { seedStDemoData } from "./sections/study/models/seed.js";
import { StTopic } from "./sections/study/models/topic.model.js";
import authRoutes from "./routes/auth.routes.js";
import { ensureCampusAdmin } from "./controllers/auth.controller.js";
import { seedDemoUsers } from "./seeds/demo-users.seed.js";
import { User } from "./models/user.model.js";

const app = express();
app.use(cors);
app.use(express.json());

// ===== FEATURE: Mount app-wide and section routes - START =====
app.get("/", (req, res) => res.send("CampusConnect Khabar Dabar API is running!"));
app.use("/api", authRoutes);
app.use("/api/khabar-dabar", khabarDabarRouter);
app.use("/api/study", studyRouter);

app.use("/api", notFound);
app.use(errorHandler);
// ===== FEATURE: Mount app-wide and section routes - END =====

const PORT = process.env.PORT || 5000;

try {
  // ===== FEATURE: Start database and seed accounts - START =====
  // Logins sign a token with JWT_SECRET, so the server must not start without it.
  if (!process.env.JWT_SECRET) throw new Error("Set JWT_SECRET in backend/.env");
  await connectDB();
  await User.syncIndexes();
  await seedDemoUsers();
  await ensureCampusAdmin();
  if (process.env.SEED_KD === "true") await seedKdDemoMenu();
  await StTopic.syncIndexes();
  if (process.env.SEED_ST === "true") await seedStDemoData();
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  // ===== FEATURE: Start database and seed accounts - END =====
} catch (error) {
  if (error.message && (error.message.startsWith("Set ") || error.message.startsWith("Demo passwords"))) {
    console.error(error.message);
  }
  process.exit(1); // the reason was already printed by connectDB
}
