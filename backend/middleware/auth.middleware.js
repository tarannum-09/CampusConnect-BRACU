// This middleware reads the shared login token and checks roles.
// ===== FEATURE: Shared login and role checks - START =====
import jwt from "jsonwebtoken";

export function requireLogin(req, res, next) {
  const header = req.get("Authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return res.status(401).json({ message: "Login required" });

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired login" });
  }
}

export function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: "Login required" });
    if (req.user.role !== role) return res.status(403).json({ message: "Wrong role" });
    next();
  };
}
// ===== FEATURE: Shared login and role checks - END =====
