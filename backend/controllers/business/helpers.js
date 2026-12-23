// Small helpers shared by the Business Section controllers (IDs, text, admin check, email).
import mongoose from "mongoose";
import { sendBusinessEmail } from "../../utils/gmail.js";

// Return the logged-in user's ID from the shared login middleware.
export function getUserId(req) {
  return String(req.user?.id || req.user?._id || "");
}

// Check that a value is a valid MongoDB ObjectId.
export function isValidId(value) {
  return mongoose.Types.ObjectId.isValid(String(value || ""));
}

// Turn any value into trimmed text.
export function cleanText(value) {
  if (value === undefined || value === null) return "";
  return String(value).trim();
}

// Make user text safe to use inside a regular-expression search.
export function escapeRegex(value) {
  return cleanText(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// True when the logged-in user is the Business section admin or the CampusConnect admin.
export function isAdminUser(req) {
  return (
    req.user?.role === "campus_admin" ||
    (req.user?.role === "admin" && req.user?.section === "business")
  );
}

// Route guard: stop the request with 403 unless the user is an admin.
export function onlyAdmins(req, res, next) {
  if (!isAdminUser(req)) {
    return res.status(403).json({ message: "Only an admin can do this" });
  }
  next();
}

// Send an email in the background; a Gmail problem never breaks the request.
export function sendEmailSafely(to, subject, text) {
  if (!to) return;
  sendBusinessEmail({ to, subject, text }).then(() => {
    console.log(`Business email sent to ${to}: ${subject}`);
  }).catch((error) => {
    console.error("Business email was not sent:", error.message);
  });
}
