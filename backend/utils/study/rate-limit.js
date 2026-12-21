// This helper provides in-memory sliding-window rate limiting for Study Section endpoints.

// ===== FEATURE: Study Section rate limiting - START =====
// Prunes expired timestamps across keys so the in-memory store stays bounded.
function pruneExpired(store, cutoff) {
  for (const [key, timestamps] of store) {
    const active = timestamps.filter((time) => time > cutoff);
    if (active.length) store.set(key, active);
    else store.delete(key);
  }
}

// Creates an Express middleware limiting requests per user (or IP) within windowMs.
export function createRateLimiter({
  windowMs = 10 * 60 * 1000,
  max = 20,
  message = "Too many requests. Please try again later.",
  now = () => Date.now(),
} = {}) {
  const store = new Map();

  return function studyRateLimit(req, res, next) {
    const currentTime = now();
    pruneExpired(store, currentTime - windowMs);

    const key = String(req.user?.id || req.ip || "unknown");
    const hits = store.get(key) || [];
    if (hits.length >= max) {
      return res.status(429).json({ message });
    }

    hits.push(currentTime);
    store.set(key, hits);
    next();
  };
}
// ===== FEATURE: Study Section rate limiting - END =====
