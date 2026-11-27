const jwt = require("jsonwebtoken");
const User = require("../models/user");

const COOKIE_NAME = "campushire_token";

/**
 * Parse the raw Cookie header into a key/value map without external dependencies.
 */
const parseCookies = (cookieHeader = "") => {
  const cookies = {};
  if (!cookieHeader) return cookies;

  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(val);
    } catch {
      cookies[key] = val;
    }
  }
  return cookies;
};

/**
 * Extract JWT from the HTTP-only cookie first, falling back to Bearer token.
 */
const extractToken = (req) => {
  const cookies = parseCookies(req.headers.cookie);
  if (cookies[COOKIE_NAME]) {
    return cookies[COOKIE_NAME];
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.split(" ")[1];
  }

  return null;
};

/**
 * Authenticate the current request using JWT and attach the active user to req.user.
 */
const authenticateUser = async (req, res, next) => {
  try {
    const token = extractToken(req);

    if (!token) {
      return res.status(401).json({
        message: "Authentication required. Please log in.",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({
        message: "User account no longer exists.",
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        message: "This account has been deactivated. Contact the placement cell.",
      });
    }

    if (decoded.role && decoded.role !== user.role) {
      return res.status(401).json({
        message: "Role mismatch in session token. Please log in again.",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        message: "Your session has expired. Please log in again.",
      });
    }

    return res.status(401).json({
      message: "Invalid authentication token. Please log in again.",
    });
  }
};

module.exports = {
  COOKIE_NAME,
  authenticateUser,
  protect: authenticateUser,
};
