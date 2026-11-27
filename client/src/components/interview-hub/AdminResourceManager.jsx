import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  FolderPlus,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { apiRequest } from "../../api/client";
import { formatCategoryLabel, getDifficultyBadgeClass } from "./hubUtils";

const EMPTY_RESOURCE_FORM = {
  title: "",
  description: "",
  category: "core-cs",
  subcategory: "",
  moduleName: "",
  topic: "",
  difficulty: "Beginner",
  resourceType: "lesson",
  estimatedDuration: "20",
  learningObjectives: "",
  overview: "",
  revisionNotes: "",
  qaQuestion: "",
  qaAnswer: "",
  externalUrl: "",
  attachmentName: "",
  attachmentUrl: "",
  tags: "",
  companyName: "",
  authorName: "",
  isPublished: true,
};

/**
 * Full CMS panel inside AdminDashboard -> Preparation Resources for managing lessons, categories, and quizzes.
 */
function AdminResourceManager({ onParentReload }) {
  const [tab, setTab] = useState("resources"); // resources | categories | tests
  const [resources, setResources] = useState([]);
  const [categories, setCategories] = useState([]);
  const [tests, setTests] = useState([]);

  const [filterCat, setFilterCat] = useState("all");
  const [filterPub, setFilterPub] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_RESOURCE_FORM);

  const [catForm, setCatForm] = useState({
    title: "",
    description: "",
    difficultyLevel: "Beginner to Advanced",
  });

  const [testForm, setTestForm] = useState({
    title: "",
    description: "",
    category: "technical-mcq",
    topic: "",
    difficulty: "Beginner",
    timeLimitMinutes: "15",
    prompt: "",
    optionA: "",
    optionB: "",
    optionC: "",
    optionD: "",
    correctIndex: "0",
    explanation: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const fetchCmsData = useCallback(async () => {
    const [resData, catData, testData] = await Promise.all([
      apiRequest("/api/admin/resources"),
      apiRequest("/api/admin/categories"),
      apiRequest("/api/admin/tests"),
    ]);
    return {
      resources: resData.resources || [],
      categories: catData.categories || [],
      tests: testData.tests || [],
    };
  }, []);

  const refreshCms = useCallback(async () => {
    try {
      const data = await fetchCmsData();
      setResources(data.resources);
      setCategories(data.categories);
      setTests(data.tests);
      if (onParentReload) onParentReload();
    } catch (err) {
      setError(err.message || "Failed to refresh resources.");
    }
  }, [fetchCmsData, onParentReload]);

  useEffect(() => {
    let cancelled = false;
    fetchCmsData()
      .then((data) => {
        if (!cancelled) {
          setResources(data.resources);
          setCategories(data.categories);
          setTests(data.tests);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Failed to load resource CMS.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchCmsData]);

  const startEdit = (item) => {
    setEditingId(item._id);
    setError("");
    setNotice("");
    const firstQa = item.content?.interviewQuestions?.[0];
    setForm({
      title: item.title || "",
      description: item.description || item.summary || "",
      category: item.category || "core-cs",
      subcategory: item.subcategory || "",
      moduleName: item.moduleName || "",
      topic: item.topic || "",
      difficulty: item.difficulty || "Beginner",
      resourceType: item.resourceType || "lesson",
      estimatedDuration: String(item.estimatedDuration || 15),
      learningObjectives: (item.learningObjectives || []).join(", "),
      overview: item.content?.overview || "",
      revisionNotes: (item.content?.revisionNotes || []).join("\n"),
      qaQuestion: firstQa?.question || "",
      qaAnswer: firstQa?.answer || "",
      externalUrl: item.externalUrl || item.link || "",
      attachmentName: item.attachment?.fileName || "",
      attachmentUrl: item.attachment?.url || "",
      tags: (item.tags || []).join(", "),
      companyName: item.companyName || "",
      authorName: item.authorName || "",
      isPublished: item.isPublished !== false,
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_RESOURCE_FORM);
  };

  const handleSaveResource = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    try {
      const notesList = form.revisionNotes
        .split("\n")
        .map((n) => n.trim())
        .filter(Boolean);

      const contentPayload = {
        overview: form.overview.trim() || form.description.trim(),
        revisionNotes: notesList,
      };
      if (form.qaQuestion.trim() && form.qaAnswer.trim()) {
        contentPayload.interviewQuestions = [
          {
            question: form.qaQuestion.trim(),
            answer: form.qaAnswer.trim(),
            level: "Basic",
          },
        ];
      }

      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        summary: form.description.trim(),
        category: form.category,
        subcategory: form.subcategory.trim(),
        moduleName: form.moduleName.trim(),
        topic: form.topic.trim(),
        difficulty: form.difficulty,
        resourceType: form.resourceType,
        estimatedDuration: Number(form.estimatedDuration) || 15,
        learningObjectives: form.learningObjectives,
        externalUrl: form.externalUrl.trim(),
        attachment: {
          fileName: form.attachmentName.trim(),
          url: form.attachmentUrl.trim(),
          fileType: form.attachmentUrl.trim() ? "document" : "",
        },
        tags: form.tags,
        companyName: form.companyName.trim(),
        authorName: form.authorName.trim(),
        isPublished: form.isPublished,
        content: contentPayload,
      };

      const data = editingId
        ? await apiRequest(`/api/admin/resources/${editingId}`, {
            method: "PUT",
            body: payload,
          })
        : await apiRequest("/api/admin/resources", {
            method: "POST",
            body: payload,
          });

      setNotice(data.message);
      resetForm();
      await refreshCms();
    } catch (err) {
      setError(err.message || "Failed to save resource.");
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (item) => {
    setError("");
    setNotice("");
    try {
      const data = await apiRequest(`/api/admin/resources/${item._id}/publish`, {
        method: "PATCH",
        body: { isPublished: !item.isPublished },
      });
      setNotice(data.message);
      await refreshCms();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteResource = async (id) => {
    setError("");
    setNotice("");
    try {
      const data = await apiRequest(`/api/admin/resources/${id}`, {
        method: "DELETE",
      });
      if (editingId === id) resetForm();
      setNotice(data.message);
      await refreshCms();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      const data = await apiRequest("/api/admin/categories", {
        method: "POST",
        body: catForm,
      });
      setNotice(data.message);
      setCatForm({
        title: "",
        description: "",
        difficultyLevel: "Beginner to Advanced",
      });
      await refreshCms();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateTest = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      const options = [
        testForm.optionA,
        testForm.optionB,
        testForm.optionC,
        testForm.optionD,
      ]
        .map((o) => o.trim())
        .filter(Boolean);

      const data = await apiRequest("/api/admin/tests", {
        method: "POST",
        body: {
          title: testForm.title,
          description: testForm.description,
          category: testForm.category,
          topic: testForm.topic,
          difficulty: testForm.difficulty,
          timeLimitMinutes: Number(testForm.timeLimitMinutes) || 15,
          isPublished: true,
          questions: [
            {
              prompt: testForm.prompt,
              options,
              correctIndex: Number(testForm.correctIndex) || 0,
              explanation: testForm.explanation,
              topic: testForm.topic,
            },
          ],
        },
      });
      setNotice(data.message);
      setTestForm({
        title: "",
        description: "",
        category: "technical-mcq",
        topic: "",
        difficulty: "Beginner",
        timeLimitMinutes: "15",
        prompt: "",
        optionA: "",
        optionB: "",
        optionC: "",
        optionD: "",
        correctIndex: "0",
        explanation: "",
      });
      await refreshCms();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleTestPublish = async (test) => {
    setError("");
    setNotice("");
    try {
      const data = await apiRequest(`/api/admin/tests/${test._id}/publish`, {
        method: "PATCH",
        body: { isPublished: !test.isPublished },
      });
      setNotice(data.message);
      await refreshCms();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteTest = async (id) => {
    setError("");
    setNotice("");
    try {
      const data = await apiRequest(`/api/admin/tests/${id}`, {
        method: "DELETE",
      });
      setNotice(data.message);
      await refreshCms();
    } catch (err) {
      setError(err.message);
    }
  };

  const visibleResources = resources.filter((r) => {
    if (r.category === "experience") return false;
    if (filterCat !== "all" && r.category !== filterCat) return false;
    if (filterPub === "published" && !r.isPublished) return false;
    if (filterPub === "draft" && r.isPublished) return false;
    if (
      searchTerm.trim() &&
      !`${r.title} ${r.topic} ${r.moduleName}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="hub-container">
      <div className="hub-subnav">
        <button
          type="button"
          className={`hub-subnav-btn ${tab === "resources" ? "active" : ""}`}
          onClick={() => setTab("resources")}
        >
          Learning Resources ({resources.filter((r) => r.category !== "experience").length})
        </button>
        <button
          type="button"
          className={`hub-subnav-btn ${tab === "categories" ? "active" : ""}`}
          onClick={() => setTab("categories")}
        >
          Categories ({categories.length})
        </button>
        <button
          type="button"
          className={`hub-subnav-btn ${tab === "tests" ? "active" : ""}`}
          onClick={() => setTab("tests")}
        >
          Practice Quizzes ({tests.length})
        </button>
      </div>

      {error && <div className="auth-error">{error}</div>}
      {notice && (
        <div className="workspace-success">
          <CheckCircle2 size={16} />
          {notice}
        </div>
      )}

      {tab === "resources" && (
        <div className="dash-two-col">
          <div className="dash-panel">
            <div className="dash-panel-head">
              <div>
                <h2>
                  {editingId
                    ? "Edit Learning Resource"
                    : "Create Learning Resource"}
                </h2>
                <p>
                  Publish structured lessons, guides, documents, and interview Q&amp;As.
                </p>
              </div>
              {editingId && (
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={resetForm}
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <form className="workspace-form" onSubmit={handleSaveResource}>
              <div className="workspace-form-grid">
                <label className="auth-field workspace-span-2">
                  <span>Title</span>
                  <div className="auth-input-wrap">
                    <input
                      value={form.title}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, title: e.target.value }))
                      }
                      placeholder="e.g. Dynamic Programming Patterns"
                      required
                    />
                  </div>
                </label>

                <label className="auth-field">
                  <span>Category</span>
                  <div className="auth-input-wrap">
                    <select
                      value={form.category}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, category: e.target.value }))
                      }
                    >
                      {categories
                        .filter((c) => c.slug !== "mock-test")
                        .map((c) => (
                          <option key={c.slug} value={c.slug}>
                            {c.title}
                          </option>
                        ))}
                      <option value="interview">Legacy Interview</option>
                    </select>
                  </div>
                </label>

                <label className="auth-field">
                  <span>Difficulty Level</span>
                  <div className="auth-input-wrap">
                    <select
                      value={form.difficulty}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, difficulty: e.target.value }))
                      }
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                </label>

                <label className="auth-field">
                  <span>Module Name / Subcategory</span>
                  <div className="auth-input-wrap">
                    <input
                      value={form.moduleName}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, moduleName: e.target.value }))
                      }
                      placeholder="e.g. DBMS / Java / Google"
                    />
                  </div>
                </label>

                <label className="auth-field">
                  <span>Topic</span>
                  <div className="auth-input-wrap">
                    <input
                      value={form.topic}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, topic: e.target.value }))
                      }
                      placeholder="e.g. Indexing & Transactions"
                    />
                  </div>
                </label>

                <label className="auth-field">
                  <span>Resource Type</span>
                  <div className="auth-input-wrap">
                    <select
                      value={form.resourceType}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, resourceType: e.target.value }))
                      }
                    >
                      <option value="lesson">Lesson</option>
                      <option value="guide">Guide</option>
                      <option value="coding-problem">Coding Problem</option>
                      <option value="question-bank">Question Bank</option>
                      <option value="company-guide">Company Guide</option>
                      <option value="gd-topic">GD Topic</option>
                      <option value="document">PDF / Document</option>
                    </select>
                  </div>
                </label>

                <label className="auth-field">
                  <span>Est. Duration (mins)</span>
                  <div className="auth-input-wrap">
                    <input
                      type="number"
                      min="1"
                      value={form.estimatedDuration}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          estimatedDuration: e.target.value,
                        }))
                      }
                    />
                  </div>
                </label>

                <label className="auth-field workspace-span-2">
                  <span>Description / Summary</span>
                  <textarea
                    className="workspace-textarea"
                    rows={2}
                    value={form.description}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, description: e.target.value }))
                    }
                    placeholder="Concise overview displayed on category cards..."
                    required
                  />
                </label>

                <label className="auth-field workspace-span-2">
                  <span>Lesson Content / Overview</span>
                  <textarea
                    className="workspace-textarea"
                    rows={3}
                    value={form.overview}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, overview: e.target.value }))
                    }
                    placeholder="Detailed concept explanation shown inside the lesson..."
                  />
                </label>

                <label className="auth-field workspace-span-2">
                  <span>Learning Objectives (comma separated)</span>
                  <div className="auth-input-wrap">
                    <input
                      value={form.learningObjectives}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          learningObjectives: e.target.value,
                        }))
                      }
                      placeholder="Understand B+ Trees, Compare 3NF vs BCNF"
                    />
                  </div>
                </label>

                <label className="auth-field workspace-span-2">
                  <span>Revision Notes (one per line)</span>
                  <textarea
                    className="workspace-textarea"
                    rows={2}
                    value={form.revisionNotes}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, revisionNotes: e.target.value }))
                    }
                    placeholder="Key takeaway 1&#10;Key takeaway 2"
                  />
                </label>

                <label className="auth-field">
                  <span>Practice Question (optional)</span>
                  <div className="auth-input-wrap">
                    <input
                      value={form.qaQuestion}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, qaQuestion: e.target.value }))
                      }
                      placeholder="Interview question..."
                    />
                  </div>
                </label>

                <label className="auth-field">
                  <span>Answer (optional)</span>
                  <div className="auth-input-wrap">
                    <input
                      value={form.qaAnswer}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, qaAnswer: e.target.value }))
                      }
                      placeholder="Concise answer..."
                    />
                  </div>
                </label>

                <label className="auth-field">
                  <span>External URL (optional)</span>
                  <div className="auth-input-wrap">
                    <input
                      type="url"
                      value={form.externalUrl}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, externalUrl: e.target.value }))
                      }
                      placeholder="https://..."
                    />
                  </div>
                </label>

                <label className="auth-field">
                  <span>PDF / Document URL (optional)</span>
                  <div className="auth-input-wrap">
                    <input
                      type="url"
                      value={form.attachmentUrl}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          attachmentUrl: e.target.value,
                        }))
                      }
                      placeholder="https://.../notes.pdf"
                    />
                  </div>
                </label>

                <label className="auth-field">
                  <span>Attachment Title</span>
                  <div className="auth-input-wrap">
                    <input
                      value={form.attachmentName}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          attachmentName: e.target.value,
                        }))
                      }
                      placeholder="DBMS_Notes.pdf"
                    />
                  </div>
                </label>

                <label className="auth-field">
                  <span>Tags (comma separated)</span>
                  <div className="auth-input-wrap">
                    <input
                      value={form.tags}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, tags: e.target.value }))
                      }
                      placeholder="dbms, sql, indexing"
                    />
                  </div>
                </label>

                <label className="remember-check workspace-span-2">
                  <input
                    type="checkbox"
                    checked={form.isPublished}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, isPublished: e.target.checked }))
                    }
                  />
                  <span>Publish immediately (visible to students)</span>
                </label>
              </div>

              <div className="workspace-form-actions">
                <button
                  type="submit"
                  className="workspace-save-btn admin-save-btn"
                  disabled={saving}
                >
                  <Plus size={16} />
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Resource"
                      : "Save Resource"}
                </button>
              </div>
            </form>
          </div>

          <div className="dash-panel">
            <div className="dash-panel-head">
              <div>
                <h2>Manage Resources ({visibleResources.length})</h2>
                <p>Edit, publish/unpublish, or delete educational material.</p>
              </div>
            </div>

            <div className="hub-admin-filters">
              <div className="dash-search-inline hub-search-grow">
                <Search size={15} />
                <input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Filter by title or topic..."
                />
              </div>

              <select
                className="dash-select"
                value={filterCat}
                onChange={(e) => setFilterCat(e.target.value)}
              >
                <option value="all">All Categories</option>
                {categories
                  .filter((c) => c.slug !== "mock-test")
                  .map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.shortLabel || c.title}
                    </option>
                  ))}
              </select>

              <select
                className="dash-select"
                value={filterPub}
                onChange={(e) => setFilterPub(e.target.value)}
              >
                <option value="all">All Status</option>
                <option value="published">Published</option>
                <option value="draft">Unpublished / Draft</option>
              </select>
            </div>

            {loading ? (
              <p className="dash-muted-line">Loading resources...</p>
            ) : visibleResources.length > 0 ? (
              <div className="dash-list hub-admin-scroll">
                {visibleResources.map((item) => (
                  <div className="dash-list-row" key={item._id}>
                    <div>
                      <strong>{item.title}</strong>
                      <span>
                        {formatCategoryLabel(item.category)}
                        {item.moduleName ? ` • ${item.moduleName}` : ""} •{" "}
                        <span className={getDifficultyBadgeClass(item.difficulty)}>
                          {item.difficulty}
                        </span>{" "}
                        •{" "}
                        {item.isPublished ? "Published" : "Draft (Hidden)"}
                      </span>
                    </div>

                    <div className="hub-lesson-actions">
                      <button
                        type="button"
                        className="secondary-btn"
                        onClick={() => startEdit(item)}
                        title="Edit resource"
                      >
                        <Edit3 size={14} />
                        Edit
                      </button>
                      <button
                        type="button"
                        className="secondary-btn"
                        onClick={() => handleTogglePublish(item)}
                        title={item.isPublished ? "Unpublish" : "Publish"}
                      >
                        {item.isPublished ? <EyeOff size={14} /> : <Eye size={14} />}
                        {item.isPublished ? "Unpublish" : "Publish"}
                      </button>
                      <button
                        type="button"
                        className="workspace-remove-btn"
                        onClick={() => handleDeleteResource(item._id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="dash-muted-line">No resources match this filter.</p>
            )}
          </div>
        </div>
      )}

      {tab === "categories" && (
        <div className="dash-two-col">
          <div className="dash-panel">
            <div className="dash-panel-head">
              <div>
                <h2>Create Learning Category</h2>
                <p>Add new preparation tracks to the Student Hub.</p>
              </div>
            </div>
            <form className="workspace-form" onSubmit={handleCreateCategory}>
              <div className="workspace-form-grid">
                <label className="auth-field workspace-span-2">
                  <span>Category Title</span>
                  <div className="auth-input-wrap">
                    <input
                      value={catForm.title}
                      onChange={(e) =>
                        setCatForm((p) => ({ ...p, title: e.target.value }))
                      }
                      placeholder="e.g. System Design Basics"
                      required
                    />
                  </div>
                </label>
                <label className="auth-field workspace-span-2">
                  <span>Difficulty Range</span>
                  <div className="auth-input-wrap">
                    <input
                      value={catForm.difficultyLevel}
                      onChange={(e) =>
                        setCatForm((p) => ({
                          ...p,
                          difficultyLevel: e.target.value,
                        }))
                      }
                    />
                  </div>
                </label>
                <label className="auth-field workspace-span-2">
                  <span>Description</span>
                  <textarea
                    className="workspace-textarea"
                    rows={3}
                    value={catForm.description}
                    onChange={(e) =>
                      setCatForm((p) => ({ ...p, description: e.target.value }))
                    }
                    placeholder="What students will learn in this category..."
                    required
                  />
                </label>
              </div>
              <div className="workspace-form-actions">
                <button
                  type="submit"
                  className="workspace-save-btn admin-save-btn"
                >
                  <FolderPlus size={16} />
                  Create Category
                </button>
              </div>
            </form>
          </div>

          <div className="dash-panel">
            <div className="dash-panel-head">
              <div>
                <h2>Existing Categories ({categories.length})</h2>
                <p>Active tracks available in the Learning Hub.</p>
              </div>
            </div>
            <div className="dash-list">
              {categories.map((c) => (
                <div className="dash-list-row" key={c._id}>
                  <div>
                    <strong>{c.title}</strong>
                    <span>
                      slug: {c.slug} • {c.difficultyLevel}
                    </span>
                  </div>
                  <span className="status-pill eligible">
                    {c.isPublished ? "Published" : "Hidden"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "tests" && (
        <div className="dash-two-col">
          <div className="dash-panel">
            <div className="dash-panel-head">
              <div>
                <h2>Create Practice MCQ Quiz</h2>
                <p>Add timed assessments for student mock practice.</p>
              </div>
            </div>
            <form className="workspace-form" onSubmit={handleCreateTest}>
              <div className="workspace-form-grid">
                <label className="auth-field workspace-span-2">
                  <span>Assessment Title</span>
                  <div className="auth-input-wrap">
                    <input
                      value={testForm.title}
                      onChange={(e) =>
                        setTestForm((p) => ({ ...p, title: e.target.value }))
                      }
                      placeholder="e.g. DBMS & SQL Sprint Quiz"
                      required
                    />
                  </div>
                </label>
                <label className="auth-field">
                  <span>Category</span>
                  <div className="auth-input-wrap">
                    <select
                      value={testForm.category}
                      onChange={(e) =>
                        setTestForm((p) => ({ ...p, category: e.target.value }))
                      }
                    >
                      <option value="technical-mcq">Technical MCQ</option>
                      <option value="aptitude">Aptitude</option>
                      <option value="logical">Logical Reasoning</option>
                      <option value="programming">Programming</option>
                      <option value="hr-practice">HR Practice</option>
                      <option value="mixed">Mixed Assessment</option>
                    </select>
                  </div>
                </label>
                <label className="auth-field">
                  <span>Time Limit (mins)</span>
                  <div className="auth-input-wrap">
                    <input
                      type="number"
                      min="1"
                      value={testForm.timeLimitMinutes}
                      onChange={(e) =>
                        setTestForm((p) => ({
                          ...p,
                          timeLimitMinutes: e.target.value,
                        }))
                      }
                    />
                  </div>
                </label>
                <label className="auth-field workspace-span-2">
                  <span>Question Prompt</span>
                  <div className="auth-input-wrap">
                    <input
                      value={testForm.prompt}
                      onChange={(e) =>
                        setTestForm((p) => ({ ...p, prompt: e.target.value }))
                      }
                      placeholder="Enter MCQ question..."
                      required
                    />
                  </div>
                </label>
                <label className="auth-field">
                  <span>Option A</span>
                  <div className="auth-input-wrap">
                    <input
                      value={testForm.optionA}
                      onChange={(e) =>
                        setTestForm((p) => ({ ...p, optionA: e.target.value }))
                      }
                      required
                    />
                  </div>
                </label>
                <label className="auth-field">
                  <span>Option B</span>
                  <div className="auth-input-wrap">
                    <input
                      value={testForm.optionB}
                      onChange={(e) =>
                        setTestForm((p) => ({ ...p, optionB: e.target.value }))
                      }
                      required
                    />
                  </div>
                </label>
                <label className="auth-field">
                  <span>Option C</span>
                  <div className="auth-input-wrap">
                    <input
                      value={testForm.optionC}
                      onChange={(e) =>
                        setTestForm((p) => ({ ...p, optionC: e.target.value }))
                      }
                    />
                  </div>
                </label>
                <label className="auth-field">
                  <span>Option D</span>
                  <div className="auth-input-wrap">
                    <input
                      value={testForm.optionD}
                      onChange={(e) =>
                        setTestForm((p) => ({ ...p, optionD: e.target.value }))
                      }
                    />
                  </div>
                </label>
                <label className="auth-field">
                  <span>Correct Option</span>
                  <div className="auth-input-wrap">
                    <select
                      value={testForm.correctIndex}
                      onChange={(e) =>
                        setTestForm((p) => ({
                          ...p,
                          correctIndex: e.target.value,
                        }))
                      }
                    >
                      <option value="0">Option A</option>
                      <option value="1">Option B</option>
                      <option value="2">Option C</option>
                      <option value="3">Option D</option>
                    </select>
                  </div>
                </label>
                <label className="auth-field">
                  <span>Explanation</span>
                  <div className="auth-input-wrap">
                    <input
                      value={testForm.explanation}
                      onChange={(e) =>
                        setTestForm((p) => ({
                          ...p,
                          explanation: e.target.value,
                        }))
                      }
                      placeholder="Why this option is correct..."
                    />
                  </div>
                </label>
              </div>
              <div className="workspace-form-actions">
                <button
                  type="submit"
                  className="workspace-save-btn admin-save-btn"
                >
                  <Plus size={16} />
                  Create Assessment
                </button>
              </div>
            </form>
          </div>

          <div className="dash-panel">
            <div className="dash-panel-head">
              <div>
                <h2>Published Assessments ({tests.length})</h2>
                <p>Toggle visibility or remove quizzes.</p>
              </div>
            </div>
            <div className="dash-list">
              {tests.map((t) => (
                <div className="dash-list-row" key={t._id}>
                  <div>
                    <strong>{t.title}</strong>
                    <span>
                      {t.questions?.length || 0} questions • {t.timeLimitMinutes} min •{" "}
                      {t.isPublished ? "Published" : "Draft"}
                    </span>
                  </div>
                  <div className="hub-lesson-actions">
                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={() => handleToggleTestPublish(t)}
                    >
                      {t.isPublished ? "Unpublish" : "Publish"}
                    </button>
                    <button
                      type="button"
                      className="workspace-remove-btn"
                      onClick={() => handleDeleteTest(t._id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminResourceManager;
