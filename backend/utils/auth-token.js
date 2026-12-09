// This helper creates the JWT returned after a CampusConnect user signs in.
// ===== FEATURE: Shared login tokens - START =====
import jwt from "jsonwebtoken";

// This function signs the shared account details into a seven-day JWT.
export function makeToken(user) {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role, tag: user.tag || "", section: user.section },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}
// ===== FEATURE: Shared login tokens - END =====
