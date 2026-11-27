const express = require("express");
const { authenticateUser } = require("../middleware/authMiddleware");
const { createRateLimiter } = require("../middleware/rateLimitMiddleware");
const {
  studentRegister,
  studentLogin,
  adminLogin,
  getMe,
  logout,
  forgotPassword,
  updateOwnProfile,
  changePassword,
  updatePreferences,
  getOwnActivity,
} = require("../controllers/authController");

const router = express.Router();

const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: "Too many authentication attempts. Please try again in a few minutes.",
});

router.post("/student/register", authRateLimiter, studentRegister);
router.post("/student/login", authRateLimiter, studentLogin);
router.post("/admin/login", authRateLimiter, adminLogin);
router.post("/forgot-password", authRateLimiter, forgotPassword);

// Backwards-compatible aliases
router.post("/register", authRateLimiter, studentRegister);
router.post("/login", authRateLimiter, studentLogin);

router.get("/me", authenticateUser, getMe);
router.post("/logout", logout);
router.put("/profile", authenticateUser, updateOwnProfile);
router.put("/change-password", authenticateUser, changePassword);
router.put("/preferences", authenticateUser, updatePreferences);
router.get("/activity", authenticateUser, getOwnActivity);

module.exports = router;
