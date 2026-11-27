const mongoose = require("mongoose");
const Resource = require("../models/Resource");
const LearningCategory = require("../models/LearningCategory");
const LearningProgress = require("../models/LearningProgress");
const Bookmark = require("../models/Bookmark");
const PracticeTest = require("../models/PracticeTest");
const TestAttempt = require("../models/TestAttempt");

const DIFFICULTY_RANK = { Beginner: 1, Intermediate: 2, Advanced: 3 };

const publishedFilter = (extra = {}) => ({
  isPublished: true,
  visibility: { $ne: "archived" },
  ...extra,
});

const buildResourceFilter = (query = {}) => {
  const filter = publishedFilter();

  if (query.category && query.category !== "all") {
    filter.category = String(query.category).trim();
  }
  if (query.subcategory) {
    filter.subcategory = new RegExp(String(query.subcategory).trim(), "i");
  }
  if (query.moduleName) {
    filter.moduleName = new RegExp(String(query.moduleName).trim(), "i");
  }
  if (query.difficulty && query.difficulty !== "all") {
    filter.difficulty = String(query.difficulty).trim();
  }
  if (query.resourceType && query.resourceType !== "all") {
    filter.resourceType = String(query.resourceType).trim();
  }
  if (query.topic) {
    filter.topic = new RegExp(String(query.topic).trim(), "i");
  }

  const q = String(query.q || "").trim();
  if (q) {
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [
      { title: regex },
      { summary: regex },
      { description: regex },
      { topic: regex },
      { moduleName: regex },
      { subcategory: regex },
      { companyName: regex },
      { tags: regex },
    ];
  }

  return filter;
};

const annotateResources = async (studentId, resources) => {
  const resourceIds = resources.map((r) => r._id);
  const [bookmarks, progressDocs] = await Promise.all([
    Bookmark.find({
      student: studentId,
      resource: { $in: resourceIds },
    }).lean(),
    LearningProgress.find({
      student: studentId,
      resource: { $in: resourceIds },
    }).lean(),
  ]);

  const bookmarkedSet = new Set(bookmarks.map((b) => String(b.resource)));
  const progressMap = new Map(
    progressDocs.map((p) => [String(p.resource), p])
  );

  return resources.map((res) => {
    const prog = progressMap.get(String(res._id));
    return {
      ...res,
      isBookmarked: bookmarkedSet.has(String(res._id)),
      isCompleted: Boolean(prog?.completed),
      progressPercent: prog?.progressPercent || 0,
      lastAccessedAt: prog?.lastAccessedAt || null,
    };
  });
};

/**
 * GET /api/v1/resources/overview
 */
const getHubOverview = async (req, res) => {
  try {
    const studentId = req.user._id;

    const [
      publishedResources,
      categories,
      progressDocs,
      bookmarks,
      attempts,
      totalTests,
    ] = await Promise.all([
      Resource.find(publishedFilter())
        .select("_id title summary category moduleName difficulty estimatedDuration order")
        .sort({ order: 1, createdAt: -1 })
        .lean(),
      LearningCategory.find({ isPublished: true }).sort({ order: 1 }).lean(),
      LearningProgress.find({ student: studentId })
        .populate({
          path: "resource",
          match: publishedFilter(),
          select: "_id title summary category moduleName difficulty estimatedDuration",
        })
        .sort({ lastAccessedAt: -1 })
        .lean(),
      Bookmark.find({ student: studentId })
        .populate({ path: "resource", match: publishedFilter(), select: "_id" })
        .lean(),
      TestAttempt.find({ student: studentId })
        .populate("test", "title category difficulty")
        .sort({ createdAt: -1 })
        .lean(),
      PracticeTest.countDocuments({ isPublished: true }),
    ]);

    const publishedIdSet = new Set(publishedResources.map((r) => String(r._id)));
    const validProgress = progressDocs.filter((p) => p.resource);
    const completedDocs = validProgress.filter((p) => p.completed);
    const validBookmarks = bookmarks.filter((b) => b.resource);

    const totalResources = publishedResources.length;
    const completedLessons = completedDocs.length;
    const learningProgressPercent =
      totalResources > 0
        ? Math.round((completedLessons / totalResources) * 100)
        : 0;

    // Count resources & completed lessons per category
    const countByCat = {};
    const completedByCat = {};
    const completedIdSet = new Set(
      completedDocs.map((d) => String(d.resource._id))
    );

    for (const r of publishedResources) {
      countByCat[r.category] = (countByCat[r.category] || 0) + 1;
      if (completedIdSet.has(String(r._id))) {
        completedByCat[r.category] = (completedByCat[r.category] || 0) + 1;
      }
    }

    const enrichedCategories = categories.map((cat) => {
      const resourceCount =
        cat.slug === "mock-test" ? totalTests : countByCat[cat.slug] || 0;
      const completedCount = completedByCat[cat.slug] || 0;
      return {
        ...cat,
        resourceCount,
        completedCount,
      };
    });

    const latestProgress = validProgress[0] || null;
    const continueLearning = latestProgress
      ? {
          resource: latestProgress.resource,
          progressPercent: latestProgress.completed
            ? 100
            : Math.max(latestProgress.progressPercent || 35, 35),
          completed: latestProgress.completed,
          lastAccessedAt: latestProgress.lastAccessedAt,
        }
      : publishedResources[0]
        ? {
            resource: publishedResources[0],
            progressPercent: 0,
            completed: false,
            lastAccessedAt: null,
          }
        : null;

    res.status(200).json({
      stats: {
        totalResources,
        completedLessons,
        learningProgressPercent,
        savedResources: validBookmarks.length,
        testsCompleted: attempts.length,
        totalTests,
      },
      continueLearning,
      recentResources: validProgress
        .slice(0, 6)
        .map((p) => ({
          ...p.resource,
          completed: p.completed,
          lastAccessedAt: p.lastAccessedAt,
        })),
      recentTestAttempts: attempts.slice(0, 5),
      categories: enrichedCategories,
      hasPublishedContent: totalResources > 0 || totalTests > 0,
    });
  } catch (error) {
    console.error("Hub overview error:", error.message);
    res.status(500).json({ message: "Failed to load Interview Preparation Hub." });
  }
};

/**
 * GET /api/v1/resources/categories
 */
const getCategories = async (req, res) => {
  try {
    const [categories, counts, totalTests] = await Promise.all([
      LearningCategory.find({ isPublished: true }).sort({ order: 1 }).lean(),
      Resource.aggregate([
        { $match: publishedFilter() },
        { $group: { _id: "$category", count: { $sum: 1 } } },
      ]),
      PracticeTest.countDocuments({ isPublished: true }),
    ]);

    const countMap = new Map(counts.map((c) => [c._id, c.count]));
    const result = categories.map((cat) => ({
      ...cat,
      resourceCount:
        cat.slug === "mock-test" ? totalTests : countMap.get(cat.slug) || 0,
    }));

    res.status(200).json({ categories: result });
  } catch (error) {
    console.error("Get categories error:", error.message);
    res.status(500).json({ message: "Failed to load learning categories." });
  }
};

/**
 * GET /api/v1/resources & GET /api/v1/resources/search
 */
const listOrSearchResources = async (req, res) => {
  try {
    const filter = buildResourceFilter(req.query);
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 50)
    );
    const sortParam = String(req.query.sort || "order");

    let sortSpec = { order: 1, createdAt: 1 };
    if (sortParam === "newest") sortSpec = { createdAt: -1 };

    const [allMatching, total] = await Promise.all([
      Resource.find(filter)
        .select("-content.sections -content.examples -content.interviewQuestions")
        .sort(sortSpec)
        .lean(),
      Resource.countDocuments(filter),
    ]);

    let ordered = allMatching;
    if (sortParam === "difficulty-asc") {
      ordered = [...allMatching].sort(
        (a, b) =>
          (DIFFICULTY_RANK[a.difficulty] || 9) -
          (DIFFICULTY_RANK[b.difficulty] || 9)
      );
    } else if (sortParam === "difficulty-desc") {
      ordered = [...allMatching].sort(
        (a, b) =>
          (DIFFICULTY_RANK[b.difficulty] || 0) -
          (DIFFICULTY_RANK[a.difficulty] || 0)
      );
    }

    const sliced = ordered.slice((page - 1) * limit, page * limit);
    const annotated = await annotateResources(req.user._id, sliced);

    res.status(200).json({
      resources: annotated,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    console.error("Search resources error:", error.message);
    res.status(500).json({ message: "Failed to fetch learning resources." });
  }
};

/**
 * GET /api/v1/resources/bookmarks
 */
const getBookmarks = async (req, res) => {
  try {
    const bookmarks = await Bookmark.find({ student: req.user._id })
      .populate({
        path: "resource",
        match: publishedFilter(),
        select: "-content.sections -content.examples",
      })
      .sort({ createdAt: -1 })
      .lean();

    const resources = bookmarks
      .map((b) => b.resource)
      .filter(Boolean);

    const annotated = await annotateResources(req.user._id, resources);
    res.status(200).json({ bookmarks: annotated });
  } catch (error) {
    console.error("Get bookmarks error:", error.message);
    res.status(500).json({ message: "Failed to load bookmarked resources." });
  }
};

/**
 * POST /api/v1/resources/:id/bookmark
 */
const addBookmark = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Resource not found." });
    }

    const resource = await Resource.findOne(
      publishedFilter({ _id: req.params.id })
    ).select("_id");
    if (!resource) {
      return res.status(404).json({ message: "Resource not found." });
    }

    const existing = await Bookmark.findOne({
      student: req.user._id,
      resource: resource._id,
    });
    if (existing) {
      return res.status(409).json({
        message: "This resource is already in your bookmarks.",
      });
    }

    await Bookmark.create({
      student: req.user._id,
      resource: resource._id,
    });

    res.status(201).json({
      message: "Resource saved to bookmarks.",
      isBookmarked: true,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "This resource is already in your bookmarks.",
      });
    }
    console.error("Add bookmark error:", error.message);
    res.status(500).json({ message: "Failed to bookmark resource." });
  }
};

/**
 * DELETE /api/v1/resources/:id/bookmark
 */
const removeBookmark = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Resource not found." });
    }

    await Bookmark.deleteOne({
      student: req.user._id,
      resource: req.params.id,
    });

    res.status(200).json({
      message: "Removed from bookmarks.",
      isBookmarked: false,
    });
  } catch (error) {
    console.error("Remove bookmark error:", error.message);
    res.status(500).json({ message: "Failed to remove bookmark." });
  }
};

/**
 * GET /api/v1/resources/progress
 */
const getLearningProgress = async (req, res) => {
  try {
    const studentId = req.user._id;
    const [progressDocs, publishedResources, attempts] = await Promise.all([
      LearningProgress.find({ student: studentId })
        .populate({
          path: "resource",
          match: publishedFilter(),
          select: "_id title summary category moduleName difficulty estimatedDuration",
        })
        .sort({ lastAccessedAt: -1 })
        .lean(),
      Resource.find(publishedFilter())
        .select("_id category")
        .lean(),
      TestAttempt.find({ student: studentId })
        .populate("test", "title category difficulty timeLimitMinutes")
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const validProgress = progressDocs.filter((p) => p.resource);
    const completedHistory = validProgress.filter((p) => p.completed);
    const recentlyViewed = validProgress.slice(0, 10);

    const completedIds = new Set(
      completedHistory.map((p) => String(p.resource._id))
    );
    const categoryStats = {};
    for (const r of publishedResources) {
      if (!categoryStats[r.category]) {
        categoryStats[r.category] = { category: r.category, total: 0, completed: 0 };
      }
      categoryStats[r.category].total += 1;
      if (completedIds.has(String(r._id))) {
        categoryStats[r.category].completed += 1;
      }
    }

    res.status(200).json({
      summary: {
        totalResources: publishedResources.length,
        completedLessons: completedHistory.length,
        overallPercentage:
          publishedResources.length > 0
            ? Math.round(
                (completedHistory.length / publishedResources.length) * 100
              )
            : 0,
        testsAttempted: attempts.length,
      },
      categoryBreakdown: Object.values(categoryStats),
      completedHistory,
      recentlyViewed,
      testAttempts: attempts,
    });
  } catch (error) {
    console.error("Get progress error:", error.message);
    res.status(500).json({ message: "Failed to load learning progress." });
  }
};

/**
 * GET /api/v1/resources/recent
 */
const getRecentResources = async (req, res) => {
  try {
    const docs = await LearningProgress.find({ student: req.user._id })
      .populate({
        path: "resource",
        match: publishedFilter(),
        select: "_id title summary category moduleName difficulty estimatedDuration",
      })
      .sort({ lastAccessedAt: -1 })
      .limit(10)
      .lean();

    const recent = docs
      .filter((d) => d.resource)
      .map((d) => ({
        ...d.resource,
        completed: d.completed,
        progressPercent: d.progressPercent,
        lastAccessedAt: d.lastAccessedAt,
      }));

    res.status(200).json({ recent });
  } catch (error) {
    console.error("Recent resources error:", error.message);
    res.status(500).json({ message: "Failed to load recently viewed resources." });
  }
};

/**
 * GET /api/v1/resources/:id
 */
const getResourceById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Learning resource not found." });
    }

    const resource = await Resource.findOne(
      publishedFilter({ _id: req.params.id })
    ).lean();

    if (!resource) {
      return res.status(404).json({
        message: "Learning resource not found or not published.",
      });
    }

    // Track lastAccessedAt for Continue Learning & Recently Viewed
    const existingProgress = await LearningProgress.findOne({
      student: req.user._id,
      resource: resource._id,
    });

    let progressDoc = existingProgress;
    if (!existingProgress) {
      progressDoc = await LearningProgress.create({
        student: req.user._id,
        resource: resource._id,
        completed: false,
        progressPercent: 35,
        lastAccessedAt: new Date(),
      });
    } else {
      existingProgress.lastAccessedAt = new Date();
      if (!existingProgress.completed && existingProgress.progressPercent < 35) {
        existingProgress.progressPercent = 35;
      }
      await existingProgress.save();
    }

    const [bookmark, siblings] = await Promise.all([
      Bookmark.findOne({
        student: req.user._id,
        resource: resource._id,
      }).lean(),
      Resource.find(publishedFilter({ category: resource.category }))
        .select("_id title moduleName order")
        .sort({ order: 1, createdAt: 1 })
        .lean(),
    ]);

    const idx = siblings.findIndex(
      (s) => String(s._id) === String(resource._id)
    );
    const prevLesson = idx > 0 ? siblings[idx - 1] : null;
    const nextLesson =
      idx >= 0 && idx < siblings.length - 1 ? siblings[idx + 1] : null;

    res.status(200).json({
      resource: {
        ...resource,
        isBookmarked: Boolean(bookmark),
        isCompleted: Boolean(progressDoc?.completed),
        progressPercent: progressDoc?.progressPercent || 35,
      },
      navigation: {
        prevLesson,
        nextLesson,
      },
    });
  } catch (error) {
    console.error("Get resource detail error:", error.message);
    res.status(500).json({ message: "Failed to load learning lesson." });
  }
};

/**
 * POST /api/v1/resources/:id/progress
 */
const updateResourceProgress = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Resource not found." });
    }

    const resource = await Resource.findOne(
      publishedFilter({ _id: req.params.id })
    ).select("_id");
    if (!resource) {
      return res.status(404).json({ message: "Resource not found." });
    }

    const completed = Boolean(req.body.completed);
    const progressPercent = completed
      ? 100
      : Math.min(99, Math.max(0, Number(req.body.progressPercent) || 0));

    const updated = await LearningProgress.findOneAndUpdate(
      { student: req.user._id, resource: resource._id },
      {
        $set: {
          completed,
          progressPercent,
          completedAt: completed ? new Date() : null,
          lastAccessedAt: new Date(),
        },
      },
      { upsert: true, returnDocument: "after" }
    ).lean();

    res.status(200).json({
      message: completed
        ? "Lesson marked as completed!"
        : "Lesson marked as incomplete.",
      progress: updated,
    });
  } catch (error) {
    console.error("Update progress error:", error.message);
    res.status(500).json({ message: "Failed to save learning progress." });
  }
};

/**
 * GET /api/v1/resources/tests
 * Returns published practice tests WITHOUT answer keys or explanations.
 */
const listPracticeTests = async (req, res) => {
  try {
    const [tests, attempts] = await Promise.all([
      PracticeTest.find({ isPublished: true })
        .select("-questions.correctIndex -questions.explanation")
        .sort({ createdAt: 1 })
        .lean(),
      TestAttempt.find({ student: req.user._id })
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const bestByTest = new Map();
    for (const att of attempts) {
      const key = String(att.test);
      const prev = bestByTest.get(key);
      if (!prev || att.percentage > prev.percentage) {
        bestByTest.set(key, att);
      }
    }

    const enriched = tests.map((t) => {
      const best = bestByTest.get(String(t._id));
      return {
        _id: t._id,
        slug: t.slug,
        title: t.title,
        description: t.description,
        category: t.category,
        topic: t.topic,
        difficulty: t.difficulty,
        timeLimitMinutes: t.timeLimitMinutes,
        questionCount: Array.isArray(t.questions) ? t.questions.length : 0,
        bestScore: best
          ? {
              score: best.score,
              totalQuestions: best.totalQuestions,
              percentage: best.percentage,
              attemptedAt: best.createdAt,
            }
          : null,
      };
    });

    res.status(200).json({ tests: enriched });
  } catch (error) {
    console.error("List practice tests error:", error.message);
    res.status(500).json({ message: "Failed to load practice assessments." });
  }
};

/**
 * GET /api/v1/resources/tests/:id
 * Returns a single published test WITHOUT correctIndex or explanation.
 */
const getPracticeTestById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Practice test not found." });
    }

    const test = await PracticeTest.findOne({
      _id: req.params.id,
      isPublished: true,
    })
      .select("-questions.correctIndex -questions.explanation")
      .lean();

    if (!test) {
      return res.status(404).json({
        message: "Practice test not found or not published.",
      });
    }

    res.status(200).json({ test });
  } catch (error) {
    console.error("Get practice test error:", error.message);
    res.status(500).json({ message: "Failed to load practice test." });
  }
};

/**
 * POST /api/v1/resources/tests/:id/submit
 * Evaluates student's answers, saves TestAttempt, and returns score + explanations.
 */
const submitPracticeTest = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Practice test not found." });
    }

    const test = await PracticeTest.findOne({
      _id: req.params.id,
      isPublished: true,
    }).lean();

    if (!test) {
      return res.status(404).json({
        message: "Practice test not found or not published.",
      });
    }

    const { answers, timeSpentSeconds = 0 } = req.body;
    if (!Array.isArray(answers)) {
      return res.status(400).json({
        message: "Submitted answers must be an array.",
      });
    }

    const totalQuestions = test.questions.length;
    if (totalQuestions === 0) {
      return res.status(400).json({
        message: "This assessment has no questions configured.",
      });
    }

    let score = 0;
    const results = test.questions.map((q, index) => {
      const rawSelection = answers[index];
      const selectedIndex =
        typeof rawSelection === "number" && Number.isInteger(rawSelection)
          ? rawSelection
          : -1;
      const isCorrect = selectedIndex === q.correctIndex;
      if (isCorrect) score += 1;

      return {
        questionIndex: index,
        prompt: q.prompt,
        options: q.options,
        selectedIndex,
        correctIndex: q.correctIndex,
        isCorrect,
        explanation: q.explanation || "",
      };
    });

    const percentage = Math.round((score / totalQuestions) * 100);

    const attempt = await TestAttempt.create({
      student: req.user._id,
      test: test._id,
      score,
      totalQuestions,
      percentage,
      timeSpentSeconds: Math.max(0, Number(timeSpentSeconds) || 0),
      results,
    });

    res.status(201).json({
      message: "Test submitted successfully!",
      attempt: {
        _id: attempt._id,
        testTitle: test.title,
        testCategory: test.category,
        difficulty: test.difficulty,
        score,
        totalQuestions,
        percentage,
        timeSpentSeconds: attempt.timeSpentSeconds,
        results,
        createdAt: attempt.createdAt,
      },
    });
  } catch (error) {
    console.error("Submit practice test error:", error.message);
    res.status(500).json({ message: "Failed to submit practice test." });
  }
};

module.exports = {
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
};
