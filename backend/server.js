import "dotenv/config";
import express from "express";
import connectDB from "./config/db.js";
import { notFound, errorHandler } from "./middleware/index.js";
import khabarDabarRouter from "./routes/khabar-dabar/index.js";
import { seedKdDemoMenu } from "./seeds/khabar-dabar/seed.js";
import studyRouter from "./routes/study/index.js";
import { autoConfirmExpiredDeliveries } from "./controllers/study/delivery.controller.js";
import { seedStDemoData } from "./seeds/study/seed.js";
import { StTopic } from "./models/study/topic.model.js";
import matesMobilityRouter from "./routes/mates-mobility/index.js";
import { seedMmDemoPosts } from "./seeds/mates-mobility/seed.js";
import authRoutes from "./routes/auth.routes.js";
import { ensureCampusAdmin } from "./controllers/auth.controller.js";
import { seedDemoUsers } from "./seeds/demo-users.seed.js";
import { User } from "./models/user.model.js";
import businessRouter from "./routes/business/index.js";

const app = express();

// CORS CONFIGURATION
const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  ...(process.env.CLIENT_ORIGIN
    ? process.env.CLIENT_ORIGIN.split(",").map((o) => o.trim().replace(/\/+$/, "")).filter(Boolean)
    : []),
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

  // Periodically auto-confirm Delivered Paid Study topics past the 72h timeout.
  const runAutoConfirm = () => {
    autoConfirmExpiredDeliveries().catch((err) => {
      console.error("Study auto-confirm check failed:", err.message);
    });
  };
  runAutoConfirm();
  const autoConfirmTimer = setInterval(runAutoConfirm, 15 * 60 * 1000);
  autoConfirmTimer.unref();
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
