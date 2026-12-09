// Small middleware shared by the server and Khabar Dabar routes.
import { requireLogin, requireRole } from "./auth.middleware.js";

// Lets the React app (Vite dev server / Vercel) call the API (localhost / Render).
// ===== FEATURE: Cross-origin API access - START =====
export function cors(req, res, next) {
  res.header("Access-Control-Allow-Origin", process.env.CLIENT_ORIGIN || "*");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization, x-admin-key");
  res.header("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
}
// ===== FEATURE: Cross-origin API access - END =====

// ===== FEATURE: Admin role checks - START =====
export function requireAdmin(req, res, next) {
  requireLogin(req, res, () =>
     requireRole("campus_admin")(req, res, next)
  );
}

export function requireKhabarDabarAdmin(req, res, next) {
  requireLogin(req, res, () => {
    const isCampusAdmin = req.user?.role === "campus_admin";
    const isKhabarDabarAdmin =
      req.user?.role === "admin" && req.user?.section === "khabar-dabar";

    if (!isCampusAdmin && !isKhabarDabarAdmin) {
      return res.status(403).json({ message: "Wrong role" });
    }

    next();
  });
}
// ===== FEATURE: Admin role checks - END =====

// Forwards errors from async route handlers to errorHandler (works on Express 4 and 5).
// ===== FEATURE: Shared route errors - START =====
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export function notFound(req, res) {
  res.status(404).json({ message: `Route ${req.method} ${req.originalUrl} not found` });
}

export function errorHandler(err, req, res, next) {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Request body is not valid JSON" });
  }
  if (err.name === "ValidationError") return res.status(400).json({ message: Object.values(err.errors)[0].message });
  if (err.name === "CastError") return res.status(400).json({ message: "Invalid id" });
  console.error(err);
  res.status(500).json({ message: "Something went wrong on the server" });
}
// ===== FEATURE: Shared route errors - END =====
