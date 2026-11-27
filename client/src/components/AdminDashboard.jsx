import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  Bell,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { apiRequest } from "../api/client";
import ThemeToggle from "./ThemeToggle";
import AdminResourceManager from "./interview-hub/AdminResourceManager";
import AdminCompanyAndInterestManager from "./career-hub/AdminCompanyAndInterestManager";
import AccountSettings from "./AccountSettings";
import CampusHireLogo from "./CampusHireLogo";

const ADMIN_MENU_GROUPS = [
  {
    title: "Overview",
    items: [{ id: "overview", label: "Dashboard Overview", icon: LayoutDashboard }],
  },
  {
    title: "Recruitment",
    items: [
      { id: "students", label: "Student Management", icon: Users },
      { id: "companies", label: "Company Management", icon: Building2 },
      { id: "drives", label: "Placement Drives", icon: CalendarClock },
      { id: "jobs", label: "Job Opportunities", icon: BriefcaseBusiness },
    ],
  },
  {
    title: "Pipeline",
    items: [
      { id: "applications", label: "Application Management", icon: ClipboardList },
      { id: "shortlisted", label: "Shortlisted Students", icon: UserCheck },
      { id: "selected", label: "Selected Students", icon: CheckCircle2 },
    ],
  },
  {
    title: "Resources & Insights",
    items: [
      { id: "resources", label: "Preparation Resources", icon: BookOpen },
      { id: "experiences", label: "Placement Experiences", icon: MessageSquareQuote },
      { id: "analytics", label: "Reports & Analytics", icon: BarChart3 },
    ],
  },
  {
    title: "System",
    items: [
      { id: "notifications", label: "Notifications", icon: Bell },
      { id: "settings", label: "Settings", icon: Settings },
    ],
  },
];

const APP_STATUSES = [
  "Applied",
  "Shortlisted",
  "Interview",
  "Selected",
  "Rejected",
];

/**
 * Protected Placement Cell Admin Dashboard with 14 sidebar items and full CRUD backed by MongoDB.
 */
function AdminDashboard({
  user,
  onUserUpdate,
  onNavigate,
  onLogout,
  theme,
  onThemeChange,
}) {
  const [section, setSection] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [dashboard, setDashboard] = useState({
    stats: {
      totalStudents: 0,
      totalCompanies: 0,
      activeDrives: 0,
      totalApplications: 0,
      studentsShortlisted: 0,
      studentsPlaced: 0,
    },
    recentApplications: [],
    analytics: {
      studentsByBranch: [],
      applicationsByStatus: [],
    },
  });
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [resources, setResources] = useState([]);
  const [logs, setLogs] = useState([]);

  const [studentSearch, setStudentSearch] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [appStatusFilter, setAppStatusFilter] = useState("");

  const [jobForm, setJobForm] = useState({
    title: "",
    companyId: "",
    department: "",
    type: "Full-time",
    location: "",
    ctcOrStipend: "",
    minCgpa: "0",
    acceptedDegrees: "",
    acceptedStreams: "",
    specializations: "",
    educationLevel: "",
    minAcademicYear: "",
    experienceRequired: "",
    additionalCriteria: "",
    requiredSkills: "",
    eligibleBranches: "",
    passingYears: "",
    driveTitle: "",
    driveDate: "",
    deadline: "",
    officialApplyUrl: "",
    description: "",
  });

  const [resourceForm, setResourceForm] = useState({
    title: "",
    category: "interview",
    companyName: "",
    authorName: "",
    summary: "",
    link: "",
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const fetchAdminData = useCallback(async () => {
    const [dashRes, studRes, compRes, jobRes, appRes, resRes, logRes] =
      await Promise.all([
        apiRequest("/api/admin/dashboard"),
        apiRequest("/api/admin/students"),
        apiRequest("/api/admin/companies"),
        apiRequest("/api/admin/jobs"),
        apiRequest("/api/admin/applications"),
        apiRequest("/api/admin/resources"),
        apiRequest("/api/admin/logs"),
      ]);
    return { dashRes, studRes, compRes, jobRes, appRes, resRes, logRes };
  }, []);

  const applyAdminData = useCallback(
    ({ dashRes, studRes, compRes, jobRes, appRes, resRes, logRes }) => {
      setDashboard(dashRes);
      setStudents(studRes.students || []);
      setCompanies(compRes.companies || []);
      setJobs(jobRes.jobs || []);
      setApplications(appRes.applications || []);
      setResources(resRes.resources || []);
      setLogs(logRes.logs || []);
    },
    []
  );

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await fetchAdminData();
      applyAdminData(result);
    } catch (err) {
      setError(err.message || "Failed to load admin workspace.");
    } finally {
      setLoading(false);
    }
  }, [fetchAdminData, applyAdminData]);

  useEffect(() => {
    let cancelled = false;
    fetchAdminData()
      .then((result) => {
        if (!cancelled) applyAdminData(result);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Failed to load admin workspace.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchAdminData, applyAdminData]);

  const selectSection = (id) => {
    setSection(id);
    setSidebarOpen(false);
    setError("");
    setNotice("");
  };

  const handleInspectStudent = async (studentId) => {
    setError("");
    try {
      const data = await apiRequest(`/api/admin/students/${studentId}`);
      setSelectedStudent(data);
    } catch (err) {
      setError(err.message || "Could not load student profile.");
    }
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      const data = await apiRequest("/api/admin/jobs", {
        method: "POST",
        body: jobForm,
      });
      setNotice(data.message);
      setJobForm({
        title: "",
        companyId: "",
        department: "",
        type: "Full-time",
        location: "",
        ctcOrStipend: "",
        minCgpa: "0",
        acceptedDegrees: "",
        acceptedStreams: "",
        specializations: "",
        educationLevel: "",
        minAcademicYear: "",
        experienceRequired: "",
        additionalCriteria: "",
        requiredSkills: "",
        eligibleBranches: "",
        passingYears: "",
        driveTitle: "",
        driveDate: "",
        deadline: "",
        officialApplyUrl: "",
        description: "",
      });
      await loadAdminData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleJob = async (job) => {
    setError("");
    setNotice("");
    try {
      const data = await apiRequest(`/api/admin/jobs/${job._id}`, {
        method: "PUT",
        body: { isActive: !job.isActive },
      });
      setNotice(data.message);
      await loadAdminData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleTogglePublishJob = async (job) => {
    setError("");
    setNotice("");
    try {
      const data = await apiRequest(`/api/admin/jobs/${job._id}/publish`, {
        method: "PATCH",
        body: { isPublished: job.isPublished === false },
      });
      setNotice(data.message);
      await loadAdminData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleStatusChange = async (appId, status) => {
    setError("");
    setNotice("");
    try {
      const data = await apiRequest(`/api/admin/applications/${appId}/status`, {
        method: "PUT",
        body: { status },
      });
      setNotice(data.message);
      await loadAdminData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateResource = async (e, forcedCategory) => {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      const data = await apiRequest("/api/admin/resources", {
        method: "POST",
        body: {
          ...resourceForm,
          category: forcedCategory || resourceForm.category,
        },
      });
      setNotice(data.message);
      setResourceForm({
        title: "",
        category: forcedCategory || "interview",
        companyName: "",
        authorName: "",
        summary: "",
        link: "",
      });
      await loadAdminData();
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
      setNotice(data.message);
      await loadAdminData();
    } catch (err) {
      setError(err.message);
    }
  };

  const filteredStudents = students.filter((s) => {
    const matchesSearch = `${s.name} ${s.email} ${s.rollNumber} ${s.branch}`
      .toLowerCase()
      .includes(studentSearch.toLowerCase());
    const matchesBranch =
      !branchFilter ||
      (s.branch || "").toLowerCase().includes(branchFilter.toLowerCase());
    return matchesSearch && matchesBranch;
  });

  const filteredApplications = applications.filter(
    (app) => !appStatusFilter || app.status === appStatusFilter
  );
  const shortlistedApps = applications.filter((a) => a.status === "Shortlisted");
  const selectedApps = applications.filter((a) => a.status === "Selected");
  const experienceStories = resources.filter((r) => r.category === "experience");

  const renderApplicationsTable = (items, emptyMsg) =>
    items.length > 0 ? (
      <div className="dash-table-wrap">
        <table className="dash-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Roll No</th>
              <th>Role</th>
              <th>Company</th>
              <th>Status</th>
              <th>Update Status</th>
            </tr>
          </thead>
          <tbody>
            {items.map((app) => (
              <tr key={app._id}>
                <td>
                  <strong>{app.student?.name || "Student"}</strong>
                  <div className="dash-sub-cell">{app.student?.email}</div>
                </td>
                <td>{app.student?.rollNumber || "—"}</td>
                <td>{app.job?.title || "—"}</td>
                <td>{app.company?.name || "—"}</td>
                <td>
                  <span className={`status-pill status-${app.status.toLowerCase()}`}>
                    {app.status}
                  </span>
                </td>
                <td>
                  <select
                    className="dash-select"
                    value={app.status}
                    onChange={(e) => handleStatusChange(app._id, e.target.value)}
                  >
                    {APP_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : (
      <div className="empty-state-card">
        <ClipboardList size={26} />
        <h3>No records found</h3>
        <p>{emptyMsg}</p>
      </div>
    );

  return (
    <div className="dash-layout admin-dash-theme">
      <aside className={`dash-sidebar admin-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="dash-sidebar-top admin-sidebar-header">
          <button
            type="button"
            className="dash-brand-btn"
            onClick={() => onNavigate("/")}
          >
            <CampusHireLogo
              size={38}
              subtitle="Placement Cell Admin"
              variant="sidebar"
            />
          </button>
          <button
            type="button"
            className="dash-close-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="dash-nav" aria-label="Admin sidebar">
          {ADMIN_MENU_GROUPS.map((group) => (
            <div className="dash-nav-group" key={group.title}>
              <div className="dash-nav-group-label">{group.title}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`dash-nav-item ${section === item.id ? "active" : ""}`}
                    onClick={() => selectSection(item.id)}
                  >
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <div className="admin-sidebar-user">
            <span className="admin-sidebar-avatar">
              {user.name?.trim().charAt(0).toUpperCase() || "A"}
            </span>
            <div className="admin-sidebar-user-meta">
              <strong>{user.name}</strong>
              <small>{user.email}</small>
            </div>
          </div>

          <button
            type="button"
            className="dash-nav-item logout"
            onClick={onLogout}
          >
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="dash-main">
        <header className="dash-topbar">
          <div className="dash-topbar-left">
            <button
              type="button"
              className="dash-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu size={20} />
            </button>
            <div>
              <h1>Placement Cell Administration</h1>
              <p>Signed in as {user.name} ({user.email})</p>
            </div>
          </div>

          <div className="dash-topbar-actions">
            <ThemeToggle theme={theme} onThemeChange={onThemeChange} />
            <button
              type="button"
              className="secondary-btn"
              onClick={() => onNavigate("/")}
            >
              <Home size={15} />
              Public Site
            </button>
            <span className="admin-role-chip">
              <ShieldCheck size={14} />
              ADMIN
            </span>
          </div>
        </header>

        <div className="dash-content">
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

          {section === "overview" && (
            <>
              <div className="kpi-grid kpi-grid-6">
                <div className="kpi-card">
                  <span>Total Registered Students</span>
                  <strong>{dashboard.stats.totalStudents}</strong>
                </div>
                <div className="kpi-card">
                  <span>Total Companies</span>
                  <strong>{dashboard.stats.totalCompanies}</strong>
                </div>
                <div className="kpi-card accent">
                  <span>Active Placement Drives</span>
                  <strong>{dashboard.stats.activeDrives}</strong>
                </div>
                <div className="kpi-card">
                  <span>Total Applications</span>
                  <strong>{dashboard.stats.totalApplications}</strong>
                </div>
                <div className="kpi-card">
                  <span>Students Shortlisted</span>
                  <strong>{dashboard.stats.studentsShortlisted}</strong>
                </div>
                <div className="kpi-card success">
                  <span>Students Placed</span>
                  <strong>{dashboard.stats.studentsPlaced}</strong>
                </div>
              </div>

              <div className="dash-panel">
                <div className="dash-panel-head">
                  <div>
                    <h2>Recent Student Applications</h2>
                    <p>Live application activity across all active drives.</p>
                  </div>
                  <button
                    type="button"
                    className="auth-switch-link"
                    onClick={() => selectSection("applications")}
                  >
                    Manage all
                  </button>
                </div>

                {loading ? (
                  <p className="dash-muted-line">Loading live placement metrics...</p>
                ) : (
                  renderApplicationsTable(
                    dashboard.recentApplications,
                    "No applications have been submitted yet."
                  )
                )}
              </div>
            </>
          )}

          {section === "students" && (
            <div className="dash-panel">
              <div className="dash-panel-head">
                <div>
                  <h2>Student Management</h2>
                  <p>Search, filter, and inspect registered student profiles.</p>
                </div>
                <div className="dash-filters">
                  <div className="dash-search-inline">
                    <Search size={16} />
                    <input
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      placeholder="Name, email, or roll no..."
                    />
                  </div>
                  <input
                    className="dash-filter-input"
                    value={branchFilter}
                    onChange={(e) => setBranchFilter(e.target.value)}
                    placeholder="Filter by branch..."
                  />
                </div>
              </div>

              {filteredStudents.length > 0 ? (
                <div className="dash-table-wrap">
                  <table className="dash-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Roll No</th>
                        <th>Branch</th>
                        <th>Sem / Year</th>
                        <th>CGPA</th>
                        <th>Profile</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredStudents.map((s) => (
                        <tr key={s.id}>
                          <td>
                            <strong>{s.name}</strong>
                            <div className="dash-sub-cell">{s.email}</div>
                          </td>
                          <td>{s.rollNumber || "—"}</td>
                          <td>{s.branch || "—"}</td>
                          <td>
                            {s.semester || "—"} / {s.passingYear || "—"}
                          </td>
                          <td>{s.cgpa || "—"}</td>
                          <td>
                            <button
                              type="button"
                              className="secondary-btn"
                              onClick={() => handleInspectStudent(s.id)}
                            >
                              View Profile
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-state-card">
                  <Users size={26} />
                  <h3>No matching students found</h3>
                  <p>Registered student accounts appear here automatically.</p>
                </div>
              )}

              {selectedStudent && (
                <div className="student-detail-drawer">
                  <div className="dash-panel-head">
                    <div className="student-drawer-header">
                      {selectedStudent.student.profilePhoto ? (
                        <img
                          src={selectedStudent.student.profilePhoto}
                          alt={selectedStudent.student.name}
                          className="user-pill-img"
                        />
                      ) : (
                        <span className="user-pill-avatar">
                          {selectedStudent.student.name?.charAt(0).toUpperCase() || "S"}
                        </span>
                      )}
                      <div>
                        <h3>{selectedStudent.student.name}</h3>
                        <p>
                          {selectedStudent.student.email} • Roll No:{" "}
                          {selectedStudent.student.rollNumber || "Not provided"}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={() => setSelectedStudent(null)}
                    >
                      Close
                    </button>
                  </div>
                  {selectedStudent.student.headline && (
                    <p className="dash-item-body">
                      <strong>{selectedStudent.student.headline}</strong>
                    </p>
                  )}
                  <p className="dash-muted-line">
                    College: {selectedStudent.student.college || "N/A"} • Branch:{" "}
                    {selectedStudent.student.branch || "N/A"} • Semester:{" "}
                    {selectedStudent.student.semester || "N/A"} • Passing Year:{" "}
                    {selectedStudent.student.passingYear || "N/A"} • CGPA:{" "}
                    {selectedStudent.student.cgpa || "N/A"} • Phone:{" "}
                    {selectedStudent.student.phone || "N/A"}
                  </p>
                  {selectedStudent.student.bio && (
                    <p className="dash-item-body">{selectedStudent.student.bio}</p>
                  )}
                  {selectedStudent.student.resumeUrl && (
                    <a
                      href={selectedStudent.student.resumeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="dash-link-btn"
                    >
                      View Student Resume ({selectedStudent.student.resumeFileName || "Link"})
                    </a>
                  )}
                  {(selectedStudent.student.instagramUrl ||
                    selectedStudent.student.linkedinUrl ||
                    selectedStudent.student.githubUrl) && (
                    <div className="workspace-social-pills admin-social-pills">
                      {selectedStudent.student.instagramUrl && (
                        <a
                          href={selectedStudent.student.instagramUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="workspace-social-pill instagram"
                        >
                          <span>Instagram</span>
                        </a>
                      )}
                      {selectedStudent.student.linkedinUrl && (
                        <a
                          href={selectedStudent.student.linkedinUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="workspace-social-pill linkedin"
                        >
                          <span>LinkedIn</span>
                        </a>
                      )}
                      {selectedStudent.student.githubUrl && (
                        <a
                          href={selectedStudent.student.githubUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="workspace-social-pill github"
                        >
                          <span>GitHub</span>
                        </a>
                      )}
                    </div>
                  )}
                  {selectedStudent.student.skills?.length > 0 && (
                    <div className="workspace-skills-preview">
                      {selectedStudent.student.skills.map((sk) => (
                        <span key={sk} className="workspace-skill-chip">
                          {sk}
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="dash-muted-line">
                    Applications submitted: {selectedStudent.applications.length}
                  </p>
                </div>
              )}
            </div>
          )}

          {section === "companies" && (
            <AdminCompanyAndInterestManager
              companies={companies}
              onParentReload={loadAdminData}
            />
          )}

          {(section === "drives" || section === "jobs") && (
            <div className="dash-two-col">
              <div className="dash-panel">
                <div className="dash-panel-head">
                  <div>
                    <h2>
                      {section === "drives"
                        ? "Create Placement Drive"
                        : "Add Job Opportunity"}
                    </h2>
                    <p>Publish roles for students with eligibility criteria.</p>
                  </div>
                </div>

                <form className="workspace-form" onSubmit={handleCreateJob}>
                  <div className="workspace-form-grid">
                    <label className="auth-field">
                      <span>Role / Job Title</span>
                      <div className="auth-input-wrap">
                        <input
                          value={jobForm.title}
                          onChange={(e) =>
                            setJobForm((p) => ({ ...p, title: e.target.value }))
                          }
                          placeholder="Software Engineer Intern"
                          required
                        />
                      </div>
                    </label>
                    <label className="auth-field">
                      <span>Partner Company</span>
                      <div className="auth-input-wrap">
                        <select
                          value={jobForm.companyId}
                          onChange={(e) =>
                            setJobForm((p) => ({ ...p, companyId: e.target.value }))
                          }
                          required
                        >
                          <option value="">Select company</option>
                          {companies.map((c) => (
                            <option key={c._id} value={c._id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </label>
                    <label className="auth-field">
                      <span>Type</span>
                      <div className="auth-input-wrap">
                        <select
                          value={jobForm.type}
                          onChange={(e) =>
                            setJobForm((p) => ({ ...p, type: e.target.value }))
                          }
                        >
                          <option value="Full-time">Full-time</option>
                          <option value="Internship">Internship</option>
                          <option value="Part-time">Part-time</option>
                        </select>
                      </div>
                    </label>
                    <label className="auth-field">
                      <span>Department / Career Area</span>
                      <div className="auth-input-wrap">
                        <input
                          value={jobForm.department}
                          onChange={(e) =>
                            setJobForm((p) => ({ ...p, department: e.target.value }))
                          }
                          placeholder="e.g. Finance, Audit, Engineering, HR"
                        />
                      </div>
                    </label>
                    <label className="auth-field">
                      <span>Location</span>
                      <div className="auth-input-wrap">
                        <input
                          value={jobForm.location}
                          onChange={(e) =>
                            setJobForm((p) => ({ ...p, location: e.target.value }))
                          }
                          placeholder="Hyderabad / Bangalore"
                          required
                        />
                      </div>
                    </label>
                    <label className="auth-field">
                      <span>CTC / Stipend</span>
                      <div className="auth-input-wrap">
                        <input
                          value={jobForm.ctcOrStipend}
                          onChange={(e) =>
                            setJobForm((p) => ({
                              ...p,
                              ctcOrStipend: e.target.value,
                            }))
                          }
                          placeholder="As specified on official posting"
                        />
                      </div>
                    </label>
                    <label className="auth-field">
                      <span>Min CGPA (0 if none)</span>
                      <div className="auth-input-wrap">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="10"
                          value={jobForm.minCgpa}
                          onChange={(e) =>
                            setJobForm((p) => ({ ...p, minCgpa: e.target.value }))
                          }
                        />
                      </div>
                    </label>
                    <label className="auth-field">
                      <span>Accepted Degrees (CSV)</span>
                      <div className="auth-input-wrap">
                        <input
                          value={jobForm.acceptedDegrees}
                          onChange={(e) =>
                            setJobForm((p) => ({
                              ...p,
                              acceptedDegrees: e.target.value,
                            }))
                          }
                          placeholder="BBA, MBA, B.Com, B.Tech, B.Pharm, Any"
                        />
                      </div>
                    </label>
                    <label className="auth-field">
                      <span>Accepted Academic Streams (CSV)</span>
                      <div className="auth-input-wrap">
                        <input
                          value={jobForm.acceptedStreams}
                          onChange={(e) =>
                            setJobForm((p) => ({
                              ...p,
                              acceptedStreams: e.target.value,
                            }))
                          }
                          placeholder="Finance, Marketing, CSE, Hospitality"
                        />
                      </div>
                    </label>
                    <label className="auth-field">
                      <span>Specializations (CSV, optional)</span>
                      <div className="auth-input-wrap">
                        <input
                          value={jobForm.specializations}
                          onChange={(e) =>
                            setJobForm((p) => ({
                              ...p,
                              specializations: e.target.value,
                            }))
                          }
                          placeholder="Audit, Analytics, Retail Operations"
                        />
                      </div>
                    </label>
                    <label className="auth-field">
                      <span>Education Level &amp; Min Academic Year</span>
                      <div className="auth-input-wrap">
                        <input
                          value={jobForm.educationLevel}
                          onChange={(e) =>
                            setJobForm((p) => ({
                              ...p,
                              educationLevel: e.target.value,
                            }))
                          }
                          placeholder="UG / PG / Diploma"
                        />
                      </div>
                    </label>
                    <label className="auth-field">
                      <span>Required Skills (CSV)</span>
                      <div className="auth-input-wrap">
                        <input
                          value={jobForm.requiredSkills}
                          onChange={(e) =>
                            setJobForm((p) => ({
                              ...p,
                              requiredSkills: e.target.value,
                            }))
                          }
                          placeholder="Excel, Communication, Accounting, SQL"
                        />
                      </div>
                    </label>
                    <label className="auth-field">
                      <span>Drive Title</span>
                      <div className="auth-input-wrap">
                        <input
                          value={jobForm.driveTitle}
                          onChange={(e) =>
                            setJobForm((p) => ({ ...p, driveTitle: e.target.value }))
                          }
                          placeholder="Campus Drive 2026 - Phase 1"
                        />
                      </div>
                    </label>
                    <label className="auth-field">
                      <span>Application Deadline</span>
                      <div className="auth-input-wrap">
                        <input
                          type="date"
                          value={jobForm.deadline}
                          onChange={(e) =>
                            setJobForm((p) => ({ ...p, deadline: e.target.value }))
                          }
                        />
                      </div>
                    </label>
                    <label className="auth-field">
                      <span>Eligible Branches (Legacy CSV)</span>
                      <div className="auth-input-wrap">
                        <input
                          value={jobForm.eligibleBranches}
                          onChange={(e) =>
                            setJobForm((p) => ({
                              ...p,
                              eligibleBranches: e.target.value,
                            }))
                          }
                          placeholder="Leave blank or All if open"
                        />
                      </div>
                    </label>
                    <label className="auth-field">
                      <span>Passing Years (CSV)</span>
                      <div className="auth-input-wrap">
                        <input
                          value={jobForm.passingYears}
                          onChange={(e) =>
                            setJobForm((p) => ({
                              ...p,
                              passingYears: e.target.value,
                            }))
                          }
                          placeholder="2026, 2027"
                        />
                      </div>
                    </label>
                    <label className="auth-field workspace-span-2">
                      <span>Official Apply URL (optional)</span>
                      <div className="auth-input-wrap">
                        <input
                          value={jobForm.officialApplyUrl}
                          onChange={(e) =>
                            setJobForm((p) => ({
                              ...p,
                              officialApplyUrl: e.target.value,
                            }))
                          }
                          placeholder="https://careers.example.com/job/..."
                        />
                      </div>
                    </label>
                    <label className="auth-field workspace-span-2">
                      <span>Role Description &amp; Additional Criteria</span>
                      <textarea
                        className="workspace-textarea"
                        rows={3}
                        value={jobForm.description}
                        onChange={(e) =>
                          setJobForm((p) => ({ ...p, description: e.target.value }))
                        }
                        placeholder="Key responsibilities and verified role criteria..."
                      />
                    </label>
                  </div>
                  <div className="workspace-form-actions">
                    <button type="submit" className="workspace-save-btn admin-save-btn">
                      <Plus size={16} />
                      Publish Opportunity
                    </button>
                  </div>
                </form>
              </div>

              <div className="dash-panel">
                <div className="dash-panel-head">
                  <div>
                    <h2>All Drives &amp; Opportunities ({jobs.length})</h2>
                    <p>Manage active status, publish/unpublish, and role criteria.</p>
                  </div>
                </div>

                {jobs.length > 0 ? (
                  <div className="dash-list">
                    {jobs.map((job) => (
                      <div className="dash-list-row" key={job._id}>
                        <div>
                          <strong>
                            {job.title} ({job.type})
                            {job.isPublished === false ? " [Unpublished]" : ""}
                          </strong>
                          <span>
                            {job.company?.name || "Company"} • {job.location}
                            {job.acceptedDegrees?.length
                              ? ` • Degrees: ${job.acceptedDegrees.join(", ")}`
                              : ""}
                            {job.acceptedStreams?.length
                              ? ` • Streams: ${job.acceptedStreams.join(", ")}`
                              : ""}
                          </span>
                        </div>
                        <div className="ch-row-actions">
                          <button
                            type="button"
                            className="secondary-btn"
                            onClick={() => handleTogglePublishJob(job)}
                          >
                            {job.isPublished === false ? "Publish" : "Unpublish"}
                          </button>
                          <button
                            type="button"
                            className="secondary-btn"
                            onClick={() => handleToggleJob(job)}
                          >
                            {job.isActive ? "Close" : "Reopen"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="dash-muted-line">
                    Add a company first, then publish placement opportunities.
                  </p>
                )}
              </div>
            </div>
          )}

          {section === "applications" && (
            <div className="dash-panel">
              <div className="dash-panel-head">
                <div>
                  <h2>Application Management</h2>
                  <p>Review student applications and update recruitment status.</p>
                </div>
                <select
                  className="dash-select"
                  value={appStatusFilter}
                  onChange={(e) => setAppStatusFilter(e.target.value)}
                >
                  <option value="">All Statuses</option>
                  {APP_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              {renderApplicationsTable(
                filteredApplications,
                "No student applications match this filter."
              )}
            </div>
          )}

          {section === "shortlisted" && (
            <div className="dash-panel">
              <div className="dash-panel-head">
                <div>
                  <h2>Shortlisted Students ({shortlistedApps.length})</h2>
                  <p>Candidates currently in the shortlisted pipeline.</p>
                </div>
              </div>
              {renderApplicationsTable(
                shortlistedApps,
                "No students are currently marked as Shortlisted."
              )}
            </div>
          )}

          {section === "selected" && (
            <div className="dash-panel">
              <div className="dash-panel-head">
                <div>
                  <h2>Selected Students ({selectedApps.length})</h2>
                  <p>Students who received final placement selections.</p>
                </div>
              </div>
              {renderApplicationsTable(
                selectedApps,
                "No students have been marked as Selected yet."
              )}
            </div>
          )}

          {section === "resources" && (
            <AdminResourceManager onParentReload={loadAdminData} />
          )}

          {section === "experiences" && (
            <div className="dash-two-col">
              <div className="dash-panel">
                <div className="dash-panel-head">
                  <div>
                    <h2>Add Placement Experience</h2>
                    <p>Published stories appear immediately in the Student Dashboard.</p>
                  </div>
                </div>

                <form
                  className="workspace-form"
                  onSubmit={(e) => handleCreateResource(e, "experience")}
                >
                  <div className="workspace-form-grid">
                    <label className="auth-field workspace-span-2">
                      <span>Title</span>
                      <div className="auth-input-wrap">
                        <input
                          value={resourceForm.title}
                          onChange={(e) =>
                            setResourceForm((p) => ({ ...p, title: e.target.value }))
                          }
                          placeholder="SDE Intern Interview Experience — Microsoft"
                          required
                        />
                      </div>
                    </label>
                    <label className="auth-field">
                      <span>Company (optional)</span>
                      <div className="auth-input-wrap">
                        <input
                          value={resourceForm.companyName}
                          onChange={(e) =>
                            setResourceForm((p) => ({
                              ...p,
                              companyName: e.target.value,
                            }))
                          }
                          placeholder="e.g. Amazon"
                        />
                      </div>
                    </label>
                    <label className="auth-field">
                      <span>Author / Contributor</span>
                      <div className="auth-input-wrap">
                        <input
                          value={resourceForm.authorName}
                          onChange={(e) =>
                            setResourceForm((p) => ({
                              ...p,
                              authorName: e.target.value,
                            }))
                          }
                          placeholder="Placement Cell / Alumni"
                        />
                      </div>
                    </label>
                    <label className="auth-field workspace-span-2">
                      <span>External Link (optional)</span>
                      <div className="auth-input-wrap">
                        <input
                          type="url"
                          value={resourceForm.link}
                          onChange={(e) =>
                            setResourceForm((p) => ({ ...p, link: e.target.value }))
                          }
                          placeholder="https://..."
                        />
                      </div>
                    </label>
                    <label className="auth-field workspace-span-2">
                      <span>Summary / Notes</span>
                      <textarea
                        className="workspace-textarea"
                        rows={4}
                        value={resourceForm.summary}
                        onChange={(e) =>
                          setResourceForm((p) => ({ ...p, summary: e.target.value }))
                        }
                        placeholder="Key topics, round details, or study guide..."
                        required
                      />
                    </label>
                  </div>
                  <div className="workspace-form-actions">
                    <button type="submit" className="workspace-save-btn admin-save-btn">
                      <Plus size={16} />
                      Publish
                    </button>
                  </div>
                </form>
              </div>

              <div className="dash-panel">
                <div className="dash-panel-head">
                  <div>
                    <h2>Published Experiences ({experienceStories.length})</h2>
                    <p>Manage placement stories visible to students.</p>
                  </div>
                </div>
                {experienceStories.length > 0 ? (
                  <div className="dash-list">
                    {experienceStories.map((item) => (
                      <div className="dash-list-row" key={item._id}>
                        <div>
                          <strong>{item.title}</strong>
                          <span>
                            {item.category}
                            {item.companyName ? ` • ${item.companyName}` : ""}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="workspace-remove-btn"
                          onClick={() => handleDeleteResource(item._id)}
                        >
                          <Trash2 size={14} />
                          Delete
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="dash-muted-line">No placement experiences published yet.</p>
                )}
              </div>
            </div>
          )}

          {section === "analytics" && (
            <div className="dash-two-col">
              <div className="dash-panel">
                <div className="dash-panel-head">
                  <div>
                    <h2>Students by Branch</h2>
                    <p>Real distribution across registered student accounts.</p>
                  </div>
                </div>
                {dashboard.analytics.studentsByBranch.length > 0 ? (
                  <div className="dash-list">
                    {dashboard.analytics.studentsByBranch.map((b) => (
                      <div className="dash-list-row" key={b.branch}>
                        <strong>{b.branch}</strong>
                        <span className="status-pill neutral">{b.count} students</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="dash-muted-line">No student registrations yet.</p>
                )}
              </div>

              <div className="dash-panel">
                <div className="dash-panel-head">
                  <div>
                    <h2>Applications by Status</h2>
                    <p>Live pipeline counts from the Applications collection.</p>
                  </div>
                </div>
                {dashboard.analytics.applicationsByStatus.length > 0 ? (
                  <div className="dash-list">
                    {dashboard.analytics.applicationsByStatus.map((s) => (
                      <div className="dash-list-row" key={s.status}>
                        <strong>{s.status}</strong>
                        <span className={`status-pill status-${s.status.toLowerCase()}`}>
                          {s.count}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="dash-muted-line">No application records yet.</p>
                )}
              </div>
            </div>
          )}

          {section === "notifications" && (
            <div className="dash-panel">
              <div className="dash-panel-head">
                <div>
                  <h2>Authentication &amp; Activity Logs</h2>
                  <p>Recent signups, logins, and blocked attempts from MongoDB.</p>
                </div>
              </div>
              {logs.length > 0 ? (
                <div className="dash-table-wrap">
                  <table className="dash-table">
                    <thead>
                      <tr>
                        <th>Email</th>
                        <th>Action</th>
                        <th>Status</th>
                        <th>Reason</th>
                        <th>Timestamp (Local)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {logs.map((log) => (
                        <tr key={log._id}>
                          <td>{log.email}</td>
                          <td>{log.action}</td>
                          <td>
                            <span
                              className={`status-pill ${
                                log.status === "success" ? "eligible" : "warning"
                              }`}
                            >
                              {log.status}
                            </span>
                          </td>
                          <td>{log.reason || "—"}</td>
                          <td>{new Date(log.createdAt).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="dash-muted-line">No authentication logs recorded yet.</p>
              )}
            </div>
          )}

          {section === "settings" && (
            <div className="settings-stack">
              <AccountSettings
                user={user}
                onUserUpdate={onUserUpdate}
                onLogout={onLogout}
              />
              <div className="dash-panel">
                <div className="admin-cli-note" style={{ marginTop: 0 }}>
                  <strong>Provisioning additional admins:</strong> Admin accounts cannot
                  be registered publicly. Run{" "}
                  <code>npm run create-admin -- --name &quot;...&quot; --email &quot;...&quot; --password &quot;...&quot;</code>{" "}
                  inside <code>server/</code>.
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
