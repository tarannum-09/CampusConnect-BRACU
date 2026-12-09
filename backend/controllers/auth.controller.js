// This controller handles shared admin login and CampusConnect admin approvals.
import mongoose from "mongoose";
import { User } from "../models/user.model.js";
import { hashPassword, checkPassword } from "../utils/password.js";
import { makeToken } from "../utils/auth-token.js";

// ===== FEATURE: Admin account text helper - START =====
// This function trims text fields from the admin forms.
function cleanText(value) {
  return typeof value === "string" ? value.trim() : "";
}
// ===== FEATURE: Admin account text helper - END =====

// This function creates a section admin that stays pending until CampusConnect approval.
// ===== FEATURE: Section admin registration and login - START =====
export async function registerAdmin(req, res) {
  const name = cleanText(req.body?.name);
  const email = cleanText(req.body?.email).toLowerCase();
  const password = cleanText(req.body?.password);

  if (!name || !email || !password) {
    return res.status(400).json({ message: "Name, email, and password are required" });
  }
  if (await User.findOne({ email, role: "admin", section: "khabar-dabar" })) {
    return res.status(409).json({ message: "This account is already registered" });
  }

  await User.create({
    name,
    email,
    passwordHash: hashPassword(password),
    role: "admin",
    section: "khabar-dabar",
    status: "pending",
    approvedOnce: false,
  });
  res.status(201).json({ message: "Admin registration submitted. Waiting for CampusConnect approval." });
}

// This function signs in an approved section admin or the CampusConnect admin.
export async function login(req, res) {
  const email = cleanText(req.body?.email).toLowerCase();
  const password = cleanText(req.body?.password);
  if (!email || !password) return res.status(400).json({ message: "Email and password are required" });

  const user = await User.findOne({ email, role: { $in: ["admin", "campus_admin"] } });
  if (!user || !["admin", "campus_admin"].includes(user.role) || !checkPassword(password, user.passwordHash)) {
    return res.status(401).json({ message: "Invalid email or password" });
  }
  if (user.role === "admin" && user.status !== "active" && !user.approvedOnce) {
    return res.status(403).json({ message: "Your admin account is waiting for CampusConnect approval" });
  }

  res.json({
    message: "Login successful",
    token: makeToken(user),
    user: { name: user.name, email: user.email, role: user.role, section: user.section, status: user.status },
  });
}
// ===== FEATURE: Section admin registration and login - END =====

// This function creates or explicitly resets the configured CampusConnect admin account.
// ===== FEATURE: CampusConnect admin account setup - START =====
export async function ensureCampusAdmin() {
  const email = cleanText(process.env.CC_ADMIN_EMAIL).toLowerCase();
  const password = cleanText(process.env.CC_ADMIN_PASSWORD);
  if (!email || !password) return;

  const existing = await User.findOne({ email, role: "campus_admin" });
  if (existing) {
    if (process.env.CC_ADMIN_RESET_PASSWORD === "true") {
      existing.passwordHash = hashPassword(password);
      existing.status = "active";
      await existing.save();
    }
    return;
  }
  await User.create({
    name: "CampusConnect Admin",
    email,
    passwordHash: hashPassword(password),
    role: "campus_admin",
    status: "active",
  });
}
// ===== FEATURE: CampusConnect admin account setup - END =====

// This function lists section admin applications for the CampusConnect admin.
// ===== FEATURE: Section admin approval - START =====
export async function pendingAdmins(req, res) {
  const users = await User.find({ role: "admin", status: "pending" }).sort({ createdAt: -1 });
  res.json(users.map((user) => ({ id: user.id, name: user.name, email: user.email, section: user.section, status: user.status })));
}

// This function approves one pending section admin.
export async function approveAdmin(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Admin not found" });
  const user = await User.findOneAndUpdate(
    { _id: req.params.id, role: "admin", status: "pending" },
    { status: "active", approvedOnce: true },
    { new: true }
  );
  return user ? res.json({ message: "Admin approved", admin: { id: user.id, name: user.name, section: user.section } }) : res.status(404).json({ message: "Pending admin not found" });
}

// This function rejects one pending section admin.
export async function rejectAdmin(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Admin not found" });
  const user = await User.findOneAndUpdate(
    { _id: req.params.id, role: "admin", status: "pending" },
    { status: "rejected" },
    { new: true }
  );
  return user ? res.json({ message: "Admin rejected", admin: { id: user.id, name: user.name, section: user.section } }) : res.status(404).json({ message: "Pending admin not found" });
}
// ===== FEATURE: Section admin approval - END =====
