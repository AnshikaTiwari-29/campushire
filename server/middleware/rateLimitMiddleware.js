/**
 * Lightweight in-memory sliding-window rate limiter for authentication endpoints.
 */
const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  max = 20,
  message = "Too many attempts. Please wait a few minutes and try again.",
} = {}) => {
  const attempts = new Map();

  return (req, res, next) => {
    const key =
      req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
      req.ip ||
      req.socket?.remoteAddress ||
      "unknown";
    const now = Date.now();
    const windowStart = now - windowMs;

    const timestamps = (attempts.get(key) || []).filter((ts) => ts > windowStart);

    if (timestamps.length >= max) {
      return res.status(429).json({ message });
    }

    timestamps.push(now);
    attempts.set(key, timestamps);

    // Opportunistically prune stale entries to prevent unbounded growth
    if (attempts.size > 5000) {
      for (const [entryKey, entryTimes] of attempts.entries()) {
        if (entryTimes.every((ts) => ts <= windowStart)) {
          attempts.delete(entryKey);
        }
      }
    }

    next();
  };
};

module.exports = { createRateLimiter };
