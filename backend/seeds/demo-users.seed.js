// This seed adds the demo student accounts from .env when demo login is enabled.
import { User } from "../models/user.model.js";
import { hashPassword } from "../utils/password.js";

// This function creates each missing demo user and keeps demo passwords in step with .env.
// ===== FEATURE: Demo student account setup - START =====
export async function seedDemoUsers() {
  if (process.env.DEMO_LOGIN_ENABLED !== "true") return;

  for (let number = 1; number <= 3; number += 1) {
    const email = (process.env[`DEMO_USER_${number}_EMAIL`] || "").trim().toLowerCase();
    const password = process.env[`DEMO_USER_${number}_PASSWORD`] || "";
    if (number <= 2 && (!email || !password)) throw new Error("Set demo email and password for demo users 1 and 2");
    if (!email && !password) continue; // demo user 3 is optional
    if (!email || !password) throw new Error(`Set both email and password for demo user ${number}`);
    if (password.length < 8) throw new Error("Demo passwords must be at least 8 characters");

    const existing = await User.findOne({ email, role: "user" });
    if (existing) {
      // Update only demo accounts; a real account with this email is never touched.
      if (existing.isDemo) {
        existing.passwordHash = hashPassword(password);
        await existing.save();
      }
      continue;
    }

    await User.create({
      name: `Demo Student ${number}`,
      studentId: `${String(number).padStart(2, "0")}000001`,
      email,
      passwordHash: hashPassword(password),
      role: "user",
      tag: "student",
      emailVerified: true,
      isDemo: true,
      status: "active",
    });
  }
}
// ===== FEATURE: Demo student account setup - END =====
