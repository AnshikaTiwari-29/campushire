const express = require("express");
const { authenticateUser } = require("../middleware/authMiddleware");
const { authorizeRole } = require("../middleware/roleMiddleware");
const {
  getHubOverview,
  getCategories,
  listOrSearchResources,
  getBookmarks,
  addBookmark,
  removeBookmark,
  getLearningProgress,
  getRecentResources,
  getResourceById,
  updateResourceProgress,
  listPracticeTests,
  getPracticeTestById,
  submitPracticeTest,
} = require("../controllers/learningHubController");

const router = express.Router();

router.use(authenticateUser, authorizeRole("student"));

router.get("/overview", getHubOverview);
router.get("/categories", getCategories);
router.get("/search", listOrSearchResources);
router.get("/bookmarks", getBookmarks);
router.get("/progress", getLearningProgress);
router.get("/recent", getRecentResources);

router.get("/tests", listPracticeTests);
router.get("/tests/:id", getPracticeTestById);
router.post("/tests/:id/submit", submitPracticeTest);

router.get("/", listOrSearchResources);
router.get("/:id", getResourceById);
router.post("/:id/bookmark", addBookmark);
router.delete("/:id/bookmark", removeBookmark);
router.post("/:id/progress", updateResourceProgress);

module.exports = router;
