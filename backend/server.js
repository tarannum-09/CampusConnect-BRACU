import "dotenv/config";
import express from "express";
import connectDB from "./config/db.js";
import { notFound, errorHandler } from "./middleware/index.js";
import khabarDabarRouter from "./sections/khabar-dabar/index.js";
import { seedKdDemoMenu } from "./sections/khabar-dabar/models/seed.js";
import studyRouter from "./sections/study/index.js";
import { seedStDemoData } from "./sections/study/models/seed.js";
import { StTopic } from "./sections/study/models/topic.model.js";
import matesMobilityRouter from "./sections/mates-mobility/index.js";
import { seedMmDemoPosts } from "./sections/mates-mobility/models/seed.js";
import authRoutes from "./routes/auth.routes.js";
import { ensureCampusAdmin } from "./controllers/auth.controller.js";
import { seedDemoUsers } from "./seeds/demo-users.seed.js";
import { User } from "./models/user.model.js";
import businessRouter from "./sections/business/index.js";

const app = express();

// CORS CONFIGURATION
const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173"
];

app.use((req, res, next) => {
  const origin = req.headers.origin;

  if (origin && allowedOrigins.includes(origin)) {
    res.header("Access-Control-Allow-Origin", origin);
    res.header("Vary", "Origin");
    res.header("Access-Control-Allow-Credentials", "true");
    res.header(
      "Access-Control-Allow-Methods",
      "GET, POST, PUT, PATCH, DELETE, OPTIONS"
    );
    res.header(
      "Access-Control-Allow-Headers",
      "Content-Type, Authorization"
    );
  }

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

// BODY PARSER
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// MAIN ROUTES
app.get("/", (req, res) => {
  res.send("CampusConnect API is running!");
});

app.use("/api", authRoutes);
app.use("/api/khabar-dabar", khabarDabarRouter);
app.use("/api/study", studyRouter);
app.use("/api/mates-mobility", matesMobilityRouter);
app.use("/api/business", businessRouter);

// ERROR HANDLING
app.use("/api", notFound);
app.use(errorHandler);

// SERVER PORT
const PORT = process.env.PORT || 5000;

// DATABASE AND SERVER STARTUP
try {
  if (!process.env.JWT_SECRET) {
    throw new Error("Set JWT_SECRET in backend/.env");
  }

  await connectDB();

  await User.syncIndexes();
  await seedDemoUsers();
  await ensureCampusAdmin();
  if (process.env.SEED_KD === "true") await seedKdDemoMenu();
  await StTopic.syncIndexes();
  if (process.env.SEED_ST === "true") await seedStDemoData();
  if (process.env.SEED_MM === "true") await seedMmDemoPosts();

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
} catch (error) {
  if (
    error.message &&
    (
      error.message.startsWith("Set ") ||
      error.message.startsWith("Demo passwords")
    )
  ) {
    console.error(error.message);
  }

  process.exit(1);
}
