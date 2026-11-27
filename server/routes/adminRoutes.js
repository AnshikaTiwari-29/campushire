const express = require("express");
const { authenticateUser } = require("../middleware/authMiddleware");
const { authorizeRole } = require("../middleware/roleMiddleware");
const {
  getAdminDashboard,
  getStudents,
  getStudentById,
  getCompanies,
  createCompany,
  updateCompany,
  deleteCompany,
  getJobs,
  createJob,
  updateJob,
  togglePublishJob,
  getApplications,
  updateApplicationStatus,
  getResources,
  createResource,
  updateResource,
  togglePublishResource,
  deleteResource,
  getAdminCategories,
  createAdminCategory,
  getAdminTests,
  createAdminTest,
  togglePublishTest,
  deleteAdminTest,
  getAdminInterests,
  updateAdminInterestStatus,
  exportAdminInterests,
  getLoginLogs,
} = require("../controllers/adminController");

const router = express.Router();

router.use(authenticateUser, authorizeRole("admin"));

router.get("/dashboard", getAdminDashboard);
router.get("/students", getStudents);
router.get("/students/:id", getStudentById);
router.get("/companies", getCompanies);
router.post("/companies", createCompany);
router.put("/companies/:id", updateCompany);
router.delete("/companies/:id", deleteCompany);
router.get("/jobs", getJobs);
router.post("/jobs", createJob);
router.put("/jobs/:id", updateJob);
router.patch("/jobs/:id/publish", togglePublishJob);
router.get("/applications", getApplications);
router.put("/applications/:id/status", updateApplicationStatus);

router.get("/interests", getAdminInterests);
router.get("/interests/export", exportAdminInterests);
router.put("/interests/:id/status", updateAdminInterestStatus);

router.get("/resources", getResources);
router.post("/resources", createResource);
router.put("/resources/:id", updateResource);
router.patch("/resources/:id/publish", togglePublishResource);
router.delete("/resources/:id", deleteResource);

router.get("/categories", getAdminCategories);
router.post("/categories", createAdminCategory);

router.get("/tests", getAdminTests);
router.post("/tests", createAdminTest);
router.patch("/tests/:id/publish", togglePublishTest);
router.delete("/tests/:id", deleteAdminTest);

router.get("/logs", getLoginLogs);

module.exports = router;
