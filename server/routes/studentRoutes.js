const express = require("express");
const { authenticateUser } = require("../middleware/authMiddleware");
const { authorizeRole } = require("../middleware/roleMiddleware");
const {
  getStudentDashboard,
  getStudentProfile,
  updateStudentProfile,
  getStudentOpportunities,
  getStudentCompanies,
  getStudentApplications,
  applyToOpportunity,
  getStudentResources,
  getStudentNotifications,
  markNotificationRead,
} = require("../controllers/studentController");

const router = express.Router();

router.use(authenticateUser, authorizeRole("student"));

router.get("/dashboard", getStudentDashboard);
router.get("/profile", getStudentProfile);
router.put("/profile", updateStudentProfile);
router.get("/opportunities", getStudentOpportunities);
router.get("/companies", getStudentCompanies);
router.get("/applications", getStudentApplications);
router.post("/applications", applyToOpportunity);
router.get("/resources", getStudentResources);
router.get("/notifications", getStudentNotifications);
router.patch("/notifications/:id/read", markNotificationRead);

module.exports = router;
