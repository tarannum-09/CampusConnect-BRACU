// This controller requests and verifies student email codes and handles demo login.
import crypto from "crypto";
import { User } from "../models/user.model.js";
import { AuthCode } from "../models/auth-code.model.js";
import { hashPassword, checkPassword } from "../utils/password.js";
import { makeToken } from "../utils/auth-token.js";
import { sendVerificationCode } from "../utils/email.js";

const codeLifetime = 10 * 60 * 1000;
const requestWindow = 15 * 60 * 1000;

// ===== FEATURE: Student email-code validation helpers - START =====
// This function trims and lowercases an email address.
function normalizeEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

// This function accepts a valid email address.
function isStudentEmail(email) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// This function recognizes both student role names used by existing accounts.
function isStudentAccount(user) {
  return Boolean(user && ["user", "student"].includes(user.role) && !user.isDemo);
}

// This function reports whether the account has already finished email registration.
function isVerifiedStudent(user) {
  return isStudentAccount(user) && user.emailVerified === true;
}
// ===== FEATURE: Student email-code validation helpers - END =====

// This function sends a new registration or login code to a student.
// ===== FEATURE: Student email-code request - START =====
export async function requestCode(req, res) {
  const body = req.body || {};
  const email = normalizeEmail(body.email);
  const isRegistration = body.fullName !== undefined || body.studentId !== undefined;
  const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
  const studentId = typeof body.studentId === "string" ? body.studentId.trim() : "";

  if (!isStudentEmail(email)) return res.status(400).json({ message: "Enter a valid email address" });
  if (isRegistration && (!fullName || fullName.length > 100 || !/^\d{8}$/.test(studentId))) {
    return res.status(400).json({ message: "Registration needs a name and an 8-digit student ID" });
  }

  const user = await User.findOne({ email, role: { $in: ["user", "student"] } });
  if (isRegistration && isVerifiedStudent(user)) {
    return res.status(409).json({ message: "This email is already registered" });
  }
  if (isRegistration && user && !isStudentAccount(user)) {
    return res.status(409).json({ message: "This email is registered as a different account type" });
  }
  if (!isRegistration && (!isVerifiedStudent(user))) {
    return res.status(404).json({ message: "Student account not found. Register first or use demo login." });
  }

  const since = new Date(Date.now() - requestWindow);
  const requests = await AuthCode.countDocuments({ email, createdAt: { $gte: since } });
  if (requests >= 3) return res.status(429).json({ message: "Too many code requests. Try again in 15 minutes." });

  const code = String(crypto.randomInt(100000, 1000000));
  const record = await AuthCode.create({
    email,
    fullName,
    studentId,
    isRegistration,
    codeHash: hashPassword(code),
    expiresAt: new Date(Date.now() + codeLifetime),
    deleteAt: new Date(Date.now() + requestWindow),
  });

  try {
    await sendVerificationCode(email, code);
  } catch (error) {
    const errorCode = error.code || (error.message === "SMTP settings are incomplete" ? "SMTP_CONFIG" : "SMTP_ERROR");
    const responseCode = Number.isInteger(error.responseCode) ? error.responseCode : "";
    const command = error.command || "";
    console.error(`Verification email failed: ${errorCode} ${responseCode} ${command}`.trim());
    // A code that was never emailed must not count toward the 3-requests limit.
    await AuthCode.deleteOne({ _id: record._id });
    return res.status(500).json({ message: "Could not send the verification email. Check SMTP settings and try again." });
  }

  await AuthCode.updateMany({ email, _id: { $ne: record.id }, usable: true }, { usable: false });
  record.usable = true;
  await record.save();
  res.json({ message: "Verification code sent. It expires in 10 minutes." });
}
// ===== FEATURE: Student email-code request - END =====

// This function checks a code and creates or signs in its student account.
// ===== FEATURE: Student email-code verification - START =====
export async function verifyCode(req, res) {
  const email = normalizeEmail(req.body?.email);
  const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";
  if (!isStudentEmail(email) || !/^\d{6}$/.test(code)) {
    return res.status(400).json({ message: "Enter a valid email address and 6-digit code" });
  }

  const record = await AuthCode.findOne({ email, usable: true, expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 });
  if (!record) return res.status(400).json({ message: "Code expired or missing. Request a new code." });
  if (!checkPassword(code, record.codeHash)) {
    record.attempts += 1;
    if (record.attempts >= 5) record.usable = false;
    await record.save();
    return res.status(400).json({
      message: record.usable ? "Incorrect code. Try again." : "Too many incorrect codes. Request a new code.",
    });
  }
  // ===== FEATURE: Student email-code verification - END =====

  let user = await User.findOne({ email, role: { $in: ["user", "student"] } });
  if (record.isRegistration) {
    if (isVerifiedStudent(user)) {
      record.usable = false;
      await record.save();
      return res.status(409).json({ message: "This email is already registered" });
    }
    if (user && !isStudentAccount(user)) {
      record.usable = false;
      await record.save();
      return res.status(409).json({ message: "This email is registered as a different account type" });
    }
    if (!user) {
      user = await User.create({
        name: record.fullName,
        studentId: record.studentId,
        email,
        role: "user",
        tag: "student",
        emailVerified: true,
        status: "active",
      });
    }
    user.name = record.fullName;
    user.studentId = record.studentId;
    user.role = "user";
    user.tag = "student";
    user.emailVerified = true;
    user.status = "active";
    await user.save();
  } else {
    if (!isVerifiedStudent(user)) {
      record.usable = false;
      await record.save();
      return res.status(404).json({ message: "Student account not found. Register first or use demo login." });
    }
    user.role = "user";
    user.tag = "student";
    user.emailVerified = true;
    await user.save();
  }

  record.usable = false;
  await record.save();
  res.json({
    message: "Email verified",
    token: makeToken(user),
    user: { name: user.name, email: user.email, role: user.role, tag: user.tag },
  });
}

