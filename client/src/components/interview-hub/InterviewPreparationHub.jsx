import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Compass,
  Play,
  Search,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { apiRequest } from "../../api/client";
import {
  formatCategoryLabel,
  getCategoryIcon,
  getDifficultyBadgeClass,
} from "./hubUtils";
import LessonView from "./LessonView";
import PracticeTestRunner from "./PracticeTestRunner";

/**
 * Complete Interview Preparation Learning Hub integrated inside StudentDashboard.
 */
function InterviewPreparationHub({ user }) {
  const [view, setView] = useState("home"); // home | category | lesson | search | bookmarks | progress | tests | test-runner
  const [overview, setOverview] = useState(null);
  const [activeCategory, setActiveCategory] = useState(null);
  const [categoryLessons, setCategoryLessons] = useState([]);
  const [activeModuleFilter, setActiveModuleFilter] = useState("All");

  const [lessonDetail, setLessonDetail] = useState(null);
  const [lessonNav, setLessonNav] = useState({ prevLesson: null, nextLesson: null });
  const [lessonReturnView, setLessonReturnView] = useState("category");

  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState({
    category: "all",
    difficulty: "all",
    resourceType: "all",
    topic: "",
    sort: "order",
  });
  const [searchResults, setSearchResults] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [progressData, setProgressData] = useState(null);
  const [practiceTests, setPracticeTests] = useState([]);
  const [activeTestId, setActiveTestId] = useState("");

  const [loading, setLoading] = useState(true);
  const [subLoading, setSubLoading] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadOverview = useCallback(async () => {
    try {
      const data = await apiRequest("/api/v1/resources/overview");
      setOverview(data);
    } catch (err) {
      setError(err.message || "Failed to load Interview Preparation Hub.");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiRequest("/api/v1/resources/overview")
      .then((data) => {
        if (!cancelled) setOverview(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || "Failed to load Interview Preparation Hub.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const openCategory = async (categoryObj) => {
    setError("");
    setNotice("");
    setActiveCategory(categoryObj);
    setActiveModuleFilter("All");

    if (categoryObj.slug === "mock-test") {
      await openTestsList();
      return;
    }

    setView("category");
    setSubLoading(true);
    try {
      const data = await apiRequest(
        `/api/v1/resources?category=${encodeURIComponent(categoryObj.slug)}&limit=100`
      );
      setCategoryLessons(data.resources || []);
    } catch (err) {
      setError(err.message || "Failed to load category lessons.");
    } finally {
      setSubLoading(false);
    }
  };

  const openLesson = async (resourceId, returnTo = view) => {
    setError("");
    setNotice("");
    setSubLoading(true);
    if (returnTo !== "lesson") setLessonReturnView(returnTo);
    setView("lesson");
    try {
      const data = await apiRequest(`/api/v1/resources/${resourceId}`);
      setLessonDetail(data.resource);
      setLessonNav(data.navigation || { prevLesson: null, nextLesson: null });
      await loadOverview();
    } catch (err) {
      setError(err.message || "Failed to open learning resource.");
    } finally {
      setSubLoading(false);
    }
  };

  const runSearch = async (overrideQuery = searchQuery, overrideFilters = filters) => {
    setError("");
    setNotice("");
    setView("search");
    setSubLoading(true);
    try {
      const params = new URLSearchParams();
      if (overrideQuery.trim()) params.set("q", overrideQuery.trim());
      if (overrideFilters.category !== "all") {
        params.set("category", overrideFilters.category);
      }
      if (overrideFilters.difficulty !== "all") {
        params.set("difficulty", overrideFilters.difficulty);
      }
      if (overrideFilters.resourceType !== "all") {
        params.set("resourceType", overrideFilters.resourceType);
      }
      if (overrideFilters.topic.trim()) {
        params.set("topic", overrideFilters.topic.trim());
      }
      params.set("sort", overrideFilters.sort);
      params.set("limit", "100");

      const data = await apiRequest(`/api/v1/resources/search?${params.toString()}`);
      setSearchResults(data.resources || []);
    } catch (err) {
      setError(err.message || "Failed to search resources.");
    } finally {
      setSubLoading(false);
    }
  };

  const openBookmarks = async () => {
    setError("");
    setNotice("");
    setView("bookmarks");
    setSubLoading(true);
    try {
      const data = await apiRequest("/api/v1/resources/bookmarks");
      setBookmarks(data.bookmarks || []);
    } catch (err) {
      setError(err.message || "Failed to load bookmarks.");
    } finally {
      setSubLoading(false);
    }
  };

  const openProgress = async () => {
    setError("");
    setNotice("");
    setView("progress");
    setSubLoading(true);
    try {
      const data = await apiRequest("/api/v1/resources/progress");
      setProgressData(data);
    } catch (err) {
      setError(err.message || "Failed to load progress analytics.");
    } finally {
      setSubLoading(false);
    }
  };

  const openTestsList = async () => {
    setError("");
    setNotice("");
    setView("tests");
    setSubLoading(true);
    try {
      const data = await apiRequest("/api/v1/resources/tests");
      setPracticeTests(data.tests || []);
    } catch (err) {
      setError(err.message || "Failed to load practice assessments.");
    } finally {
      setSubLoading(false);
    }
  };

  const handleToggleBookmark = async (resource) => {
    setBusyAction(true);
    setError("");
    setNotice("");
    try {
      const method = resource.isBookmarked ? "DELETE" : "POST";
      const data = await apiRequest(
        `/api/v1/resources/${resource._id}/bookmark`,
        { method }
      );
      const nextBookmarked = Boolean(data.isBookmarked);
      setNotice(data.message);

      if (lessonDetail?._id === resource._id) {
        setLessonDetail((prev) => ({ ...prev, isBookmarked: nextBookmarked }));
      }
      setCategoryLessons((prev) =>
        prev.map((r) =>
          r._id === resource._id ? { ...r, isBookmarked: nextBookmarked } : r
        )
      );
      setSearchResults((prev) =>
        prev.map((r) =>
          r._id === resource._id ? { ...r, isBookmarked: nextBookmarked } : r
        )
      );
      if (view === "bookmarks" && !nextBookmarked) {
        setBookmarks((prev) => prev.filter((b) => b._id !== resource._id));
      }
      await loadOverview();
    } catch (err) {
      setError(err.message || "Could not update bookmark.");
    } finally {
      setBusyAction(false);
    }
  };

  const handleToggleComplete = async (resource) => {
    setBusyAction(true);
    setError("");
    setNotice("");
    try {
      const nextCompleted = !resource.isCompleted;
      const data = await apiRequest(
        `/api/v1/resources/${resource._id}/progress`,
        {
          method: "POST",
          body: { completed: nextCompleted },
        }
      );
      setNotice(data.message);
      if (lessonDetail?._id === resource._id) {
        setLessonDetail((prev) => ({
          ...prev,
          isCompleted: nextCompleted,
          progressPercent: nextCompleted ? 100 : 35,
        }));
      }
      setCategoryLessons((prev) =>
        prev.map((r) =>
          r._id === resource._id ? { ...r, isCompleted: nextCompleted } : r
        )
      );
      await loadOverview();
    } catch (err) {
      setError(err.message || "Could not update completion status.");
    } finally {
      setBusyAction(false);
    }
  };

  const renderLessonCard = (item, returnTo) => (
    <article className="dash-item-card hub-lesson-card" key={item._id}>
      <div className="dash-item-top">
        <span className={getDifficultyBadgeClass(item.difficulty)}>
          {item.difficulty}
        </span>
        <div className="hub-card-top-right">
          {item.isCompleted && (
            <span className="status-pill eligible">Completed</span>
          )}
          <button
            type="button"
            className={`hub-icon-btn ${item.isBookmarked ? "active" : ""}`}
            onClick={() => handleToggleBookmark(item)}
            title={item.isBookmarked ? "Remove bookmark" : "Bookmark resource"}
            aria-label="Toggle bookmark"
          >
            <Bookmark size={15} />
          </button>
        </div>
      </div>

      {item.moduleName && (
        <span className="hub-module-tag">{item.moduleName}</span>
      )}
      <h3>{item.title}</h3>
      <p className="dash-item-body">{item.summary}</p>

      <div className="hub-card-footer">
        <span className="hub-duration-pill">
          <Clock size={13} />
          {item.estimatedDuration || 15} min
        </span>
        <button
          type="button"
          className="primary-btn hub-start-btn"
          onClick={() => openLesson(item._id, returnTo)}
        >
          {item.isCompleted ? "Review Lesson" : "Start Learning"}
          <ArrowRight size={14} />
        </button>
      </div>
    </article>
  );

  if (loading) {
    return (
      <div className="dash-panel">
        <p className="dash-muted-line">Loading Interview Preparation Hub...</p>
      </div>
    );
  }

  const stats = overview?.stats || {
    totalResources: 0,
    completedLessons: 0,
    learningProgressPercent: 0,
    savedResources: 0,
    testsCompleted: 0,
  };

  const moduleNames = [
    "All",
    ...Array.from(
      new Set(categoryLessons.map((l) => l.moduleName).filter(Boolean))
    ),
  ];

  const visibleCategoryLessons =
    activeModuleFilter === "All"
      ? categoryLessons
      : categoryLessons.filter((l) => l.moduleName === activeModuleFilter);

  return (
    <div className="hub-container">
      {/* Sub-navigation bar */}
      <div className="hub-subnav">
        <button
          type="button"
          className={`hub-subnav-btn ${view === "home" || view === "category" ? "active" : ""}`}
          onClick={() => setView("home")}
        >
          <Compass size={15} />
          Hub Overview
        </button>
        <button
          type="button"
          className={`hub-subnav-btn ${view === "search" ? "active" : ""}`}
          onClick={() => runSearch()}
        >
          <Search size={15} />
          Search &amp; Filter
        </button>
        <button
          type="button"
          className={`hub-subnav-btn ${view === "bookmarks" ? "active" : ""}`}
          onClick={openBookmarks}
        >
          <Bookmark size={15} />
          Saved ({stats.savedResources})
        </button>
        <button
          type="button"
          className={`hub-subnav-btn ${view === "progress" ? "active" : ""}`}
          onClick={openProgress}
        >
          <TrendingUp size={15} />
          My Progress
        </button>
        <button
          type="button"
          className={`hub-subnav-btn ${view === "tests" || view === "test-runner" ? "active" : ""}`}
          onClick={openTestsList}
        >
          <ClipboardCheck size={15} />
          Practice Tests
        </button>
      </div>

      {error && (
        <div className="auth-error" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="workspace-success" role="status">
          <CheckCircle2 size={16} />
          {notice}
        </div>
      )}

      {view === "home" && (
        <>
          <div className="dash-panel hub-hero-banner">
            <div className="hub-hero-copy">
              <span className="eyebrow">CAMPUSHIRE LEARNING PLATFORM</span>
              <h1>Interview Preparation Hub</h1>
              <p>
                Everything you need to prepare, practice and succeed in your
                placement journey.
              </p>
              <div className="hub-welcome-note">
                <Sparkles size={16} />
                <span>
                  Welcome, <strong>{user.name.split(/\s+/)[0]}</strong>! Your
                  placement preparation journey starts here. Build your
                  confidence, strengthen your technical skills and get
                  interview-ready.
                </span>
              </div>
            </div>

            <form
              className="hub-quick-search"
              onSubmit={(e) => {
                e.preventDefault();
                runSearch(searchQuery, filters);
              }}
            >
              <Search size={17} />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search DSA, Java, DBMS, Amazon, STAR method..."
              />
              <button type="submit" className="primary-btn">
                Search
              </button>
            </form>
          </div>

          <div className="kpi-grid kpi-grid-5">
            <div className="kpi-card">
              <span>Total Learning Resources</span>
              <strong>{stats.totalResources}</strong>
            </div>
            <div className="kpi-card">
              <span>Completed Lessons</span>
              <strong>{stats.completedLessons}</strong>
            </div>
            <div className="kpi-card accent">
              <span>Learning Progress</span>
              <strong>{stats.learningProgressPercent}%</strong>
            </div>
            <div className="kpi-card">
              <span>Saved Resources</span>
              <strong>{stats.savedResources}</strong>
            </div>
            <div className="kpi-card success">
              <span>Practice Tests Completed</span>
              <strong>{stats.testsCompleted}</strong>
            </div>
          </div>

          {overview?.continueLearning?.resource && (
            <div className="dash-panel hub-continue-card">
              <div>
                <span className="eyebrow">CONTINUE LEARNING</span>
                <h2>{overview.continueLearning.resource.title}</h2>
                <p>
                  {formatCategoryLabel(
                    overview.continueLearning.resource.category
                  )}{" "}
                  •{" "}
                  {overview.continueLearning.resource.moduleName ||
                    overview.continueLearning.resource.difficulty}{" "}
                  • Progress: {overview.continueLearning.progressPercent}%
                </p>
                <div className="progress-track hub-continue-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${overview.continueLearning.progressPercent}%`,
                    }}
                  />
                </div>
              </div>
              <button
                type="button"
                className="primary-btn"
                onClick={() =>
                  openLesson(overview.continueLearning.resource._id, "home")
                }
              >
                <Play size={15} />
                Continue Learning
              </button>
            </div>
          )}

          {overview?.hasPublishedContent ? (
            <div className="dash-panel">
              <div className="dash-panel-head">
                <div>
                  <h2>Learning Categories</h2>
                  <p>
                    Explore structured placement preparation tracks from fundamentals
                    to company-specific readiness.
                  </p>
                </div>
              </div>

              <div className="hub-category-grid">
                {(overview?.categories || []).map((cat) => {
                  const Icon = getCategoryIcon(cat.iconName);
                  return (
                    <button
                      type="button"
                      key={cat._id || cat.slug}
                      className="hub-category-card"
                      onClick={() => openCategory(cat)}
                    >
                      <div className="hub-cat-head">
                        <span className="hub-cat-icon">
                          <Icon size={20} />
                        </span>
                        <span className="status-pill neutral">
                          {cat.difficultyLevel || "All Levels"}
                        </span>
                      </div>
                      <h3>{cat.title}</h3>
                      <p>{cat.description}</p>
                      <div className="hub-cat-footer">
                        <span>
                          {cat.resourceCount}{" "}
                          {cat.slug === "mock-test" ? "Tests" : "Modules"}
                        </span>
                        <span className="hub-cat-cta">
                          Open <ArrowRight size={14} />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="empty-state-card">
              <BookOpen size={28} />
              <h3>No published learning resources yet</h3>
              <p>
                Published modules added by the Placement Cell Administrator will
                appear here.
              </p>
            </div>
          )}
        </>
      )}

      {view === "category" && activeCategory && (
        <div className="dash-panel">
          <div className="hub-lesson-topbar">
            <button
              type="button"
              className="secondary-btn"
              onClick={() => setView("home")}
            >
              <ArrowLeft size={15} />
              All Categories
            </button>
            <span className="status-pill neutral">
              {categoryLessons.length} Lessons
            </span>
          </div>

          <div className="dash-panel-head">
            <div>
              <h2>{activeCategory.title}</h2>
              <p>{activeCategory.description}</p>
            </div>
          </div>

          {moduleNames.length > 2 && (
            <div className="hub-module-tabs">
              {moduleNames.map((mod) => (
                <button
                  key={mod}
                  type="button"
                  className={`hub-chip-btn ${
                    activeModuleFilter === mod ? "active" : ""
                  }`}
                  onClick={() => setActiveModuleFilter(mod)}
                >
                  {mod}
                </button>
              ))}
            </div>
          )}

          {subLoading ? (
            <p className="dash-muted-line">Loading lessons...</p>
          ) : visibleCategoryLessons.length > 0 ? (
            <div className="dash-cards-grid">
              {visibleCategoryLessons.map((item) =>
                renderLessonCard(item, "category")
              )}
            </div>
          ) : (
            <div className="empty-state-card">
              <BookOpen size={26} />
              <h3>No lessons in this section yet</h3>
              <p>Try another module tab or check back later.</p>
            </div>
          )}
        </div>
      )}

      {view === "lesson" &&
        (subLoading ? (
          <div className="dash-panel">
            <p className="dash-muted-line">Loading lesson content...</p>
          </div>
        ) : (
          <LessonView
            resource={lessonDetail}
            navigation={lessonNav}
            onBack={() =>
              setView(lessonReturnView === "lesson" ? "home" : lessonReturnView)
            }
            onOpenLesson={(id) => openLesson(id, lessonReturnView)}
            onToggleComplete={handleToggleComplete}
            onToggleBookmark={handleToggleBookmark}
            busyAction={busyAction}
          />
        ))}

      {view === "search" && (
        <div className="dash-panel">
          <div className="dash-panel-head">
            <div>
              <h2>Search &amp; Filter Learning Resources</h2>
              <p>Search across all published CampusHire preparation modules.</p>
            </div>
          </div>

          <form
            className="hub-search-toolbar"
            onSubmit={(e) => {
              e.preventDefault();
              runSearch(searchQuery, filters);
            }}
          >
            <div className="dash-search-inline hub-search-grow">
              <Search size={16} />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search keyword, topic, company, or tag..."
              />
            </div>

            <select
              className="dash-select"
              value={filters.category}
              onChange={(e) => {
                const next = { ...filters, category: e.target.value };
                setFilters(next);
                runSearch(searchQuery, next);
              }}
            >
              <option value="all">All Categories</option>
              {(overview?.categories || [])
                .filter((c) => c.slug !== "mock-test")
                .map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.shortLabel || c.title}
                  </option>
                ))}
            </select>

            <select
              className="dash-select"
              value={filters.difficulty}
              onChange={(e) => {
                const next = { ...filters, difficulty: e.target.value };
                setFilters(next);
                runSearch(searchQuery, next);
              }}
            >
              <option value="all">All Difficulties</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>

            <select
              className="dash-select"
              value={filters.resourceType}
              onChange={(e) => {
                const next = { ...filters, resourceType: e.target.value };
                setFilters(next);
                runSearch(searchQuery, next);
              }}
            >
              <option value="all">All Types</option>
              <option value="lesson">Lesson</option>
              <option value="guide">Guide</option>
              <option value="coding-problem">Coding Problem</option>
              <option value="question-bank">Question Bank</option>
              <option value="company-guide">Company Guide</option>
              <option value="gd-topic">GD Topic</option>
            </select>

            <select
              className="dash-select"
              value={filters.sort}
              onChange={(e) => {
                const next = { ...filters, sort: e.target.value };
                setFilters(next);
                runSearch(searchQuery, next);
              }}
            >
              <option value="order">Recommended Order</option>
              <option value="difficulty-asc">Beginner to Advanced</option>
              <option value="difficulty-desc">Advanced to Beginner</option>
              <option value="newest">Newest First</option>
            </select>

            <button type="submit" className="primary-btn">
              Apply
            </button>
          </form>

          {subLoading ? (
            <p className="dash-muted-line">Searching published resources...</p>
          ) : searchResults.length > 0 ? (
            <div className="dash-cards-grid">
              {searchResults.map((item) => renderLessonCard(item, "search"))}
            </div>
          ) : (
            <div className="empty-state-card">
              <Search size={26} />
              <h3>No matching resources found</h3>
              <p>Try clearing filters or searching with a broader term.</p>
            </div>
          )}
        </div>
      )}

      {view === "bookmarks" && (
        <div className="dash-panel">
          <div className="dash-panel-head">
            <div>
              <h2>Bookmarked Resources ({bookmarks.length})</h2>
              <p>Saved lessons, company guides, and question banks for quick revision.</p>
            </div>
          </div>

          {subLoading ? (
            <p className="dash-muted-line">Loading saved resources...</p>
          ) : bookmarks.length > 0 ? (
            <div className="dash-cards-grid">
              {bookmarks.map((item) => renderLessonCard(item, "bookmarks"))}
            </div>
          ) : (
            <div className="empty-state-card">
              <Bookmark size={26} />
              <h3>No bookmarked resources yet</h3>
              <p>
                Click the bookmark icon on any lesson or guide to save it for
                revision.
              </p>
            </div>
          )}
        </div>
      )}

      {view === "progress" && (
        <div className="hub-progress-stack">
          <div className="dash-panel">
            <div className="dash-panel-head">
              <div>
                <h2>My Learning Progress</h2>
                <p>Persisted automatically against your CampusHire student account.</p>
              </div>
              <span className="status-pill eligible">
                {progressData?.summary?.overallPercentage || 0}% Complete
              </span>
            </div>

            {subLoading ? (
              <p className="dash-muted-line">Loading your progress...</p>
            ) : (
              <div className="hub-category-progress-list">
                {(progressData?.categoryBreakdown || []).map((row) => {
                  const pct =
                    row.total > 0
                      ? Math.round((row.completed / row.total) * 100)
                      : 0;
                  return (
                    <div className="hub-cat-prog-row" key={row.category}>
                      <div className="hub-cat-prog-meta">
                        <strong>{formatCategoryLabel(row.category)}</strong>
                        <span>
                          {row.completed}/{row.total} lessons ({pct}%)
                        </span>
                      </div>
                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="dash-two-col">
            <div className="dash-panel">
              <div className="dash-panel-head">
                <div>
                  <h3>Completed Lessons History</h3>
                  <p>Lessons marked as completed.</p>
                </div>
              </div>
              {progressData?.completedHistory?.length > 0 ? (
                <div className="dash-list">
                  {progressData.completedHistory.map((item) => (
                    <button
                      type="button"
                      key={item._id}
                      className="dash-list-row hub-clickable-row"
                      onClick={() => openLesson(item.resource._id, "progress")}
                    >
                      <div>
                        <strong>{item.resource.title}</strong>
                        <span>{formatCategoryLabel(item.resource.category)}</span>
                      </div>
                      <small>
                        {item.completedAt
                          ? new Date(item.completedAt).toLocaleDateString()
                          : "Completed"}
                      </small>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="dash-muted-line">
                  Mark lessons as completed while studying to build your history.
                </p>
              )}
            </div>

            <div className="dash-panel">
              <div className="dash-panel-head">
                <div>
                  <h3>Practice Test Results</h3>
                  <p>Your submitted mock assessments and scores.</p>
                </div>
              </div>
              {progressData?.testAttempts?.length > 0 ? (
                <div className="dash-list">
                  {progressData.testAttempts.map((att) => (
                    <div className="dash-list-row" key={att._id}>
                      <div>
                        <strong>{att.test?.title || "Assessment"}</strong>
                        <span>
                          Score: {att.score}/{att.totalQuestions} ({att.percentage}%)
                        </span>
                      </div>
                      <small>
                        {new Date(att.createdAt).toLocaleDateString()}
                      </small>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="dash-muted-line">
                  Attempt a practice test to track your readiness score here.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {view === "tests" && (
        <div className="dash-panel">
          <div className="dash-panel-head">
            <div>
              <h2>Mock Interviews &amp; Practice Tests</h2>
              <p>
                Timed MCQ assessments with instant scoring and detailed answer
                explanations upon submission.
              </p>
            </div>
          </div>

          {subLoading ? (
            <p className="dash-muted-line">Loading practice tests...</p>
          ) : practiceTests.length > 0 ? (
            <div className="dash-cards-grid">
              {practiceTests.map((t) => (
                <article className="dash-item-card" key={t._id}>
                  <div className="dash-item-top">
                    <span className={getDifficultyBadgeClass(t.difficulty)}>
                      {t.difficulty}
                    </span>
                    <span className="hub-duration-pill">
                      <Clock size={13} />
                      {t.timeLimitMinutes} min
                    </span>
                  </div>
                  <h3>{t.title}</h3>
                  <p className="dash-item-body">{t.description}</p>
                  <p className="dash-muted-line">
                    {t.questionCount} questions • Topic: {t.topic || t.category}
                  </p>
                  {t.bestScore && (
                    <div className="hub-best-score">
                      <Award size={14} />
                      Best: {t.bestScore.score}/{t.bestScore.totalQuestions} (
                      {t.bestScore.percentage}%)
                    </div>
                  )}
                  <button
                    type="button"
                    className="primary-btn hub-start-btn"
                    onClick={() => {
                      setActiveTestId(t._id);
                      setView("test-runner");
                    }}
                  >
                    <Play size={14} />
                    Start Test
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state-card">
              <ClipboardCheck size={26} />
              <h3>No practice tests published yet</h3>
              <p>Assessments published by the Placement Cell appear here.</p>
            </div>
          )}
        </div>
      )}

      {view === "test-runner" && activeTestId && (
        <PracticeTestRunner
          testId={activeTestId}
          onExit={() => openTestsList()}
          onTestCompleted={() => loadOverview()}
        />
      )}
    </div>
  );
}

export default InterviewPreparationHub;
