// This controller rate-limits and signs in seeded demo students only.
import { User } from "../models/user.model.js";
import { checkPassword } from "../utils/password.js";
import { makeToken } from "../utils/auth-token.js";

const recentDemoAttempts = new Map();
const attemptWindow = 15 * 60 * 1000;

// ===== FEATURE: Demo login rate limiting - START =====
// This function allows no more than five demo login attempts from one IP per 15 minutes.
function isRateLimited(ip, now) {
  for (const [savedIp, times] of recentDemoAttempts) {
    const active = times.filter((time) => now - time < attemptWindow);
    if (active.length) recentDemoAttempts.set(savedIp, active);
    else recentDemoAttempts.delete(savedIp);
  }

  const attempts = recentDemoAttempts.get(ip) || [];
  if (attempts.length >= 5) return true;
  attempts.push(now);
  recentDemoAttempts.set(ip, attempts);
  return false;
}
// ===== FEATURE: Demo login rate limiting - END =====

// This function signs in demo accounts only when the demo flag is enabled.
// ===== FEATURE: Demo student login - START =====
export async function demoLogin(req, res) {
  if (process.env.DEMO_LOGIN_ENABLED !== "true") {
    return res.status(404).json({ message: "Demo login is disabled" });
  }

  const ip = req.ip || "unknown";
  if (isRateLimited(ip, Date.now())) {
    return res.status(429).json({ message: "Too many demo login attempts. Try again in 15 minutes." });
  }

  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  const user = await User.findOne({ email, role: "user", isDemo: true });
  if (!user || !checkPassword(password, user.passwordHash)) {
    return res.status(401).json({ message: "Invalid demo email or password" });
  }

  res.json({
    message: "Demo login successful",
    token: makeToken(user),
    user: { name: user.name, email: user.email, role: user.role, tag: user.tag },
  });
}
// ===== FEATURE: Demo student login - END =====
