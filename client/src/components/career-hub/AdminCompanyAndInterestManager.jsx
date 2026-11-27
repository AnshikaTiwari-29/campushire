import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  Building2,
  Download,
  Edit3,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { API_BASE, apiRequest, getStoredToken } from "../../api/client";
import {
  INDUSTRIES,
  INTEREST_STATUSES,
  getStatusBadgeClass,
} from "./careerConstants";
import CompanyLogoBadge from "./CompanyLogoBadge";

const EMPTY_COMPANY = {
  name: "",
  industry: "IT & Technology",
  location: "",
  headquarters: "",
  website: "",
  careersUrl: "",
  logoUrl: "",
  brandColor: "#0d9488",
  description: "",
  careerAreas: "",
  relevantBackgrounds: "",
  entryLevelRoles: "",
  recommendedSkills: "",
  internshipInfo: "",
  featured: false,
};

/**
 * Resize uploaded logo file into compact Data URL so admins can upload logos without external hosting.
 */
function resizeLogoFile(file, maxSize = 220) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read logo file."));
    reader.onload = () => {
      if (file.type === "image/svg+xml") {
        resolve(String(reader.result));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/png"));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function AdminCompanyAndInterestManager({ companies = [], onParentReload }) {
  const [subTab, setSubTab] = useState("companies"); // companies | interests
  const [form, setForm] = useState(EMPTY_COMPANY);
  const [editingId, setEditingId] = useState("");
  const [companySearch, setCompanySearch] = useState("");
  const [industryFilter, setIndustryFilter] = useState("");

  const [interests, setInterests] = useState([]);
  const [analytics, setAnalytics] = useState({
    total: 0,
    byStatus: {},
    topCompanies: [],
    byStream: [],
    topRoles: [],
  });
  const [intSearch, setIntSearch] = useState("");
  const [intStatus, setIntStatus] = useState("");
  const [intStream, setIntStream] = useState("");
  const [intCompanyId, setIntCompanyId] = useState("");
  const [loadingInterests, setLoadingInterests] = useState(false);

  const [draftStatuses, setDraftStatuses] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const applyInterestsResponse = useCallback((data) => {
    setInterests(data.interests || []);
    setAnalytics(
      data.analytics || {
        total: 0,
        byStatus: {},
        topCompanies: [],
        byStream: [],
        topRoles: [],
      }
    );
    const drafts = {};
    (data.interests || []).forEach((item) => {
      drafts[item._id] = {
        status: item.status,
        adminRemarks: item.adminRemarks || "",
        approvedForAdditionalRegistration: Boolean(
          item.approvedForAdditionalRegistration
        ),
      };
    });
    setDraftStatuses(drafts);
  }, []);

  const fetchInterestsData = useCallback(async () => {
    const params = new URLSearchParams();
    if (intStatus) params.set("status", intStatus);
    if (intCompanyId) params.set("companyId", intCompanyId);
    if (intSearch.trim()) params.set("search", intSearch.trim());
    if (intStream.trim()) params.set("stream", intStream.trim());
    return apiRequest(`/api/admin/interests?${params.toString()}`);
  }, [intStatus, intCompanyId, intSearch, intStream]);

  const loadInterests = useCallback(async () => {
    setLoadingInterests(true);
    try {
      const data = await fetchInterestsData();
      applyInterestsResponse(data);
    } catch (err) {
      setError(err.message || "Failed to load student interests.");
    } finally {
      setLoadingInterests(false);
    }
  }, [fetchInterestsData, applyInterestsResponse]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoadingInterests(true);
      fetchInterestsData()
        .then((data) => {
          if (active) applyInterestsResponse(data);
        })
        .catch((err) => {
          if (active) setError(err.message || "Failed to load student interests.");
        })
        .finally(() => {
          if (active) setLoadingInterests(false);
        });
    }, 100);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [fetchInterestsData, applyInterestsResponse]);

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeLogoFile(file);
      setForm((prev) => ({ ...prev, logoUrl: dataUrl }));
    } catch (err) {
      setError(err.message || "Failed to process image.");
    }
  };

  const handleSaveCompany = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const endpoint = editingId
        ? `/api/admin/companies/${editingId}`
        : "/api/admin/companies";
      const data = await apiRequest(endpoint, {
        method: editingId ? "PUT" : "POST",
        body: form,
      });
      setNotice(data.message || "Company saved.");
      setForm(EMPTY_COMPANY);
      setEditingId("");
      await onParentReload?.();
    } catch (err) {
      setError(err.message || "Could not save company.");
    } finally {
      setSaving(false);
    }
  };

  const startEditCompany = (comp) => {
    setEditingId(comp._id);
    setForm({
      name: comp.name || "",
      industry: comp.industry || "IT & Technology",
      location: comp.location || "",
      headquarters: comp.headquarters || "",
      website: comp.website || "",
      careersUrl: comp.careersUrl || "",
      logoUrl: comp.logoUrl || "",
      brandColor: comp.brandColor || "#0d9488",
      description: comp.description || "",
      careerAreas: (comp.careerAreas || []).join(", "),
      relevantBackgrounds: (comp.relevantBackgrounds || []).join(", "),
      entryLevelRoles: (comp.entryLevelRoles || []).join(", "),
      recommendedSkills: (comp.recommendedSkills || []).join(", "),
      internshipInfo: comp.internshipInfo || "",
      featured: Boolean(comp.featured),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggleCompany = async (comp) => {
    setError("");
    setNotice("");
    try {
      const data = await apiRequest(`/api/admin/companies/${comp._id}`, {
        method: "PUT",
        body: { isActive: !comp.isActive },
      });
      setNotice(data.message);
      await onParentReload?.();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteCompany = async (comp) => {
    setError("");
    setNotice("");
    try {
      const data = await apiRequest(`/api/admin/companies/${comp._id}`, {
        method: "DELETE",
      });
      setNotice(data.message);
      await onParentReload?.();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveInterestStatus = async (interestId) => {
    const draft = draftStatuses[interestId];
    if (!draft) return;
    setError("");
    setNotice("");
    try {
      const data = await apiRequest(`/api/admin/interests/${interestId}/status`, {
        method: "PUT",
        body: draft,
      });
      setNotice(data.message || "Interest status updated and student notified.");
      await loadInterests();
    } catch (err) {
      setError(err.message || "Failed to update interest status.");
    }
  };

  const handleExportCsv = async () => {
    setError("");
    try {
      const token = getStoredToken();
      const res = await fetch(`${API_BASE}/api/admin/interests/export`, {
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        throw new Error("Could not export registrations CSV.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `campushire-interests-${Date.now()}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || "Could not export registrations CSV.");
    }
  };

  const filteredCompanies = companies.filter((c) => {
    if (industryFilter && c.industry !== industryFilter) return false;
    if (!companySearch.trim()) return true;
    const q = companySearch.toLowerCase();
    return (
      String(c.name || "").toLowerCase().includes(q) ||
      String(c.industry || "").toLowerCase().includes(q) ||
      String(c.location || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="dash-stack">
      <div className="ch-tab-bar">
        <button
          type="button"
          className={`ch-tab-btn ${subTab === "companies" ? "active" : ""}`}
          onClick={() => setSubTab("companies")}
        >
          <Building2 size={16} />
          Company Directory ({companies.length})
        </button>
        <button
          type="button"
          className={`ch-tab-btn ${subTab === "interests" ? "active" : ""}`}
          onClick={() => setSubTab("interests")}
        >
          <Sparkles size={16} />
          Interest Registrations ({analytics.total})
        </button>
      </div>

      {error && <div className="dash-alert error">{error}</div>}
      {notice && <div className="dash-alert success">{notice}</div>}

      {subTab === "companies" && (
        <>
          <div className="dash-panel">
            <div className="dash-panel-head">
              <div>
                <h2>{editingId ? "Edit Organization Profile" : "Add Partner Organization"}</h2>
                <p>
                  Maintain multidisciplinary career areas, relevant academic
                  backgrounds, official careers URLs, and logos.
                </p>
              </div>
              {editingId && (
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => {
                    setEditingId("");
                    setForm(EMPTY_COMPANY);
                  }}
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <form className="dash-form" onSubmit={handleSaveCompany}>
              <div className="workspace-form-grid">
                <label className="auth-field">
                  <span>Company Name</span>
                  <div className="auth-input-wrap">
                    <input
                      value={form.name}
                      onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                      placeholder="e.g. Deloitte"
                      required
                    />
                  </div>
                </label>

                <label className="auth-field">
                  <span>Industry Category</span>
                  <div className="auth-input-wrap">
                    <select
                      value={form.industry}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, industry: e.target.value }))
                      }
                    >
                      {INDUSTRIES.map((ind) => (
                        <option key={ind} value={ind}>
                          {ind}
                        </option>
                      ))}
                    </select>
                  </div>
                </label>

                <label className="auth-field">
                  <span>Operating Locations</span>
                  <div className="auth-input-wrap">
                    <input
                      value={form.location}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, location: e.target.value }))
                      }
                      placeholder="Mumbai, Bengaluru, Hyderabad"
                    />
                  </div>
                </label>

                <label className="auth-field">
                  <span>Headquarters</span>
                  <div className="auth-input-wrap">
                    <input
                      value={form.headquarters}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, headquarters: e.target.value }))
                      }
                      placeholder="Mumbai, Maharashtra, India"
                    />
                  </div>
                </label>

                <label className="auth-field">
                  <span>Official Website</span>
                  <div className="auth-input-wrap">
                    <input
                      value={form.website}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, website: e.target.value }))
                      }
                      placeholder="https://www.example.com"
                    />
                  </div>
                </label>

                <label className="auth-field">
                  <span>Official Careers Portal URL</span>
                  <div className="auth-input-wrap">
                    <input
                      value={form.careersUrl}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, careersUrl: e.target.value }))
                      }
                      placeholder="https://www.example.com/careers"
                    />
                  </div>
                </label>

                <label className="auth-field">
                  <span>Logo URL (or Upload Below)</span>
                  <div className="auth-input-wrap">
                    <input
                      value={form.logoUrl}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, logoUrl: e.target.value }))
                      }
                      placeholder="https://... or upload PNG/JPG"
                    />
                  </div>
                </label>

                <div className="auth-field">
                  <span>Upload Company Logo / Brand Color</span>
                  <div className="ch-logo-upload-row">
                    <label className="secondary-btn ch-file-btn">
                      <Upload size={14} /> Upload Logo
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={handleLogoUpload}
                      />
                    </label>
                    <input
                      type="color"
                      value={form.brandColor || "#0d9488"}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, brandColor: e.target.value }))
                      }
                      aria-label="Brand accent color"
                    />
                  </div>
                </div>

                <label className="auth-field workspace-span-2">
                  <span>Career Areas (comma separated)</span>
                  <div className="auth-input-wrap">
                    <input
                      value={form.careerAreas}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, careerAreas: e.target.value }))
                      }
                      placeholder="Consulting, Audit, Finance, HR, Technology"
                    />
                  </div>
                </label>

                <label className="auth-field workspace-span-2">
                  <span>Relevant Academic Backgrounds (comma separated)</span>
                  <div className="auth-input-wrap">
                    <input
                      value={form.relevantBackgrounds}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          relevantBackgrounds: e.target.value,
                        }))
                      }
                      placeholder="BBA / MBA, B.Com / M.Com, B.Tech / B.E., B.Sc / M.Sc"
                    />
                  </div>
                </label>

                <label className="auth-field workspace-span-2">
                  <span>Common Entry-Level Roles (comma separated)</span>
                  <div className="auth-input-wrap">
                    <input
                      value={form.entryLevelRoles}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          entryLevelRoles: e.target.value,
                        }))
                      }
                      placeholder="Business Analyst, Audit Associate, Management Trainee"
                    />
                  </div>
                </label>

                <label className="auth-field workspace-span-2">
                  <span>Recommended Skills (comma separated)</span>
                  <div className="auth-input-wrap">
                    <input
                      value={form.recommendedSkills}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          recommendedSkills: e.target.value,
                        }))
                      }
                      placeholder="Communication, Financial Analysis, Excel, SQL"
                    />
                  </div>
                </label>

                <label className="auth-field workspace-span-2">
                  <span>Company Overview</span>
                  <textarea
                    className="workspace-textarea"
                    rows={3}
                    value={form.description}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, description: e.target.value }))
                    }
                    placeholder="Verified organization summary without invented job stats..."
                  />
                </label>

                <label className="auth-field workspace-span-2">
                  <span>Internship Information (Verified)</span>
                  <input
                    className="workspace-input-bare"
                    value={form.internshipInfo}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, internshipInfo: e.target.value }))
                    }
                    placeholder="Notes on official student internship tracks..."
                  />
                </label>
              </div>

              <div className="workspace-form-actions">
                <button
                  type="submit"
                  className="workspace-save-btn admin-save-btn"
                  disabled={saving}
                >
                  {saving ? (
                    <Loader2 size={16} className="spin" />
                  ) : (
                    <Plus size={16} />
                  )}
                  {editingId ? "Update Organization" : "Add Organization"}
                </button>
              </div>
            </form>
          </div>

          <div className="dash-panel">
            <div className="dash-panel-head">
              <div>
                <h2>Partner Companies ({filteredCompanies.length})</h2>
                <p>Search, edit, deactivate, or verify organization records.</p>
              </div>
              <div className="dash-filter-row">
                <div className="dash-search-box">
                  <Search size={15} />
                  <input
                    value={companySearch}
                    onChange={(e) => setCompanySearch(e.target.value)}
                    placeholder="Search companies..."
                  />
                </div>
                <select
                  className="dash-select"
                  value={industryFilter}
                  onChange={(e) => setIndustryFilter(e.target.value)}
                >
                  <option value="">All Industries</option>
                  {INDUSTRIES.map((ind) => (
                    <option key={ind} value={ind}>
                      {ind}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="dash-list">
              {filteredCompanies.map((comp) => (
                <div className="dash-list-row" key={comp._id}>
                  <div className="ch-admin-comp-row">
                    <CompanyLogoBadge company={comp} sizeClass="sm" />
                    <div>
                      <strong>
                        {comp.name} {!comp.isActive && "(Inactive)"}
                      </strong>
                      <span>
                        {comp.industry} • {comp.location || "Multiple Hubs"}
                      </span>
                    </div>
                  </div>
                  <div className="ch-row-actions">
                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={() => startEditCompany(comp)}
                    >
                      <Edit3 size={14} /> Edit
                    </button>
                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={() => handleToggleCompany(comp)}
                    >
                      {comp.isActive ? "Deactivate" : "Activate"}
                    </button>
                    <button
                      type="button"
                      className="secondary-btn ch-withdraw-btn"
                      onClick={() => handleDeleteCompany(comp)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {subTab === "interests" && (
        <>
          <div className="ch-analytics-row">
            <div className="dash-panel">
              <h3>
                <BarChart3 size={16} /> Top Companies by Interest
              </h3>
              <div className="ch-mini-stats-list">
                {(analytics.topCompanies || []).map((row) => (
                  <div key={row.name} className="ch-mini-stat-item">
                    <span>{row.name}</span>
                    <strong>{row.count}</strong>
                  </div>
                ))}
                {analytics.topCompanies?.length === 0 && (
                  <p className="dash-muted-line">No interest records yet.</p>
                )}
              </div>
            </div>

            <div className="dash-panel">
              <h3>
                <BarChart3 size={16} /> Registrations by Academic Stream
              </h3>
              <div className="ch-mini-stats-list">
                {(analytics.byStream || []).map((row) => (
                  <div key={row.name} className="ch-mini-stat-item">
                    <span>{row.name}</span>
                    <strong>{row.count}</strong>
                  </div>
                ))}
                {analytics.byStream?.length === 0 && (
                  <p className="dash-muted-line">No stream breakdown yet.</p>
                )}
              </div>
            </div>

            <div className="dash-panel">
              <h3>
                <BarChart3 size={16} /> Most Requested Career Roles
              </h3>
              <div className="ch-mini-stats-list">
                {(analytics.topRoles || []).map((row) => (
                  <div key={row.name} className="ch-mini-stat-item">
                    <span>{row.name}</span>
                    <strong>{row.count}</strong>
                  </div>
                ))}
                {analytics.topRoles?.length === 0 && (
                  <p className="dash-muted-line">No role selections yet.</p>
                )}
              </div>
            </div>
          </div>

          <div className="dash-panel">
            <div className="dash-panel-head">
              <div>
                <h2>Student Interest Registrations ({interests.length})</h2>
                <p>
                  Review registrations across streams, update statuses, leave remarks,
                  and notify students automatically.
                </p>
              </div>
              <button
                type="button"
                className="secondary-btn"
                onClick={handleExportCsv}
              >
                <Download size={15} /> Export CSV
              </button>
            </div>

            <div className="ch-filter-controls">
              <div className="dash-search-box">
                <Search size={15} />
                <input
                  value={intSearch}
                  onChange={(e) => setIntSearch(e.target.value)}
                  placeholder="Student name, email, role..."
                />
              </div>
              <input
                className="dash-select"
                value={intStream}
                onChange={(e) => setIntStream(e.target.value)}
                placeholder="Filter stream/degree..."
              />
              <select
                className="dash-select"
                value={intCompanyId}
                onChange={(e) => setIntCompanyId(e.target.value)}
              >
                <option value="">All Companies</option>
                {companies.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                className="dash-select"
                value={intStatus}
                onChange={(e) => setIntStatus(e.target.value)}
              >
                <option value="">All Statuses</option>
                {INTEREST_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            {loadingInterests ? (
              <div className="ch-loading-box">
                <Loader2 size={20} className="spin" />
                <span>Loading registrations...</span>
              </div>
            ) : interests.length > 0 ? (
              <div className="ch-interest-list">
                {interests.map((item) => {
                  const draft = draftStatuses[item._id] || {
                    status: item.status,
                    adminRemarks: item.adminRemarks || "",
                    approvedForAdditionalRegistration: false,
                  };
                  return (
                    <div className="ch-interest-admin-card" key={item._id}>
                      <div className="ch-interest-main">
                        <div className="ch-pill-row">
                          <span className={`ch-badge ${getStatusBadgeClass(item.status)}`}>
                            {item.status}
                          </span>
                          <span className="ch-industry-pill">
                            {item.company?.name || "Organization"}
                          </span>
                        </div>
                        <h3>
                          {item.studentName || item.fullName || item.student?.name} (
                          {item.degreeProgram || item.degree || item.student?.degree || "Student"}
                          {item.academicStream ? ` • ${item.academicStream}` : ""})
                        </h3>
                        <p className="ch-interest-sub">
                          {item.email} • Preferred:{" "}
                          {(item.preferredRoles || []).join(", ")} •{" "}
                          {item.preferredEmploymentType || item.opportunityType}
                          {item.preferredLocation ? ` (${item.preferredLocation})` : ""}
                        </p>
                      </div>

                      <div className="ch-admin-edit-row">
                        <select
                          className="dash-select"
                          value={draft.status}
                          onChange={(e) =>
                            setDraftStatuses((prev) => ({
                              ...prev,
                              [item._id]: { ...draft, status: e.target.value },
                            }))
                          }
                        >
                          {INTEREST_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                        <input
                          className="dash-select ch-remarks-input"
                          value={draft.adminRemarks}
                          onChange={(e) =>
                            setDraftStatuses((prev) => ({
                              ...prev,
                              [item._id]: {
                                ...draft,
                                adminRemarks: e.target.value,
                              },
                            }))
                          }
                          placeholder="Admin remarks for student notification..."
                        />
                        <button
                          type="button"
                          className="primary-btn"
                          onClick={() => handleSaveInterestStatus(item._id)}
                        >
                          Save &amp; Notify
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="dash-muted-line">
                No student interest registrations match this filter.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default AdminCompanyAndInterestManager;
