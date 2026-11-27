import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  Code2,
  ExternalLink,
  FileText,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  Search,
  Settings,
  Target,
  User,
  X,
} from "lucide-react";
import { apiRequest } from "../api/client";
import ProfileWorkspace from "./ProfileWorkspace";
import ThemeToggle from "./ThemeToggle";
import InterviewPreparationHub from "./interview-hub/InterviewPreparationHub";
import AccountSettings from "./AccountSettings";
import CareerOpportunitiesHub from "./career-hub/CareerOpportunitiesHub";
import CampusHireLogo from "./CampusHireLogo";
import { getStatusBadgeClass } from "./career-hub/careerConstants";

const STUDENT_MENU_GROUPS = [
  {
    title: "Overview",
    items: [
      { id: "dashboard", label: "Dashboard Overview", icon: LayoutDashboard },
      { id: "profile", label: "My Profile", icon: User },
      { id: "resume", label: "Resume Management", icon: FileText },
    ],
  },
  {
    title: "Career & Opportunities",
    items: [
      { id: "opportunities", label: "Placement Opportunities", icon: BriefcaseBusiness },
      { id: "companies", label: "Explore Companies", icon: Building2 },
      { id: "applications", label: "My Applications", icon: Target },
    ],
  },
  {
    title: "Preparation & Insights",
    items: [
      { id: "interview", label: "Interview Preparation", icon: BookOpen },
      { id: "aptitude", label: "Aptitude & Coding Resources", icon: Code2 },
      { id: "experiences", label: "Placement Experiences", icon: MessageSquareQuote },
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

/**
 * Authenticated Student Dashboard with 12 sidebar sections and live MongoDB data.
 */
function StudentDashboard({
  user,
  onUserUpdate,
  onNavigate,
  onLogout,
  theme,
  onThemeChange,
}) {
  const [section, setSection] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [dashboard, setDashboard] = useState({
    stats: {
      totalOpportunities: 0,
      eligibleOpportunities: 0,
      applicationsSubmitted: 0,
      shortlistedApplications: 0,
      selectedApplications: 0,
    },
    recentApplications: [],
    upcomingOpportunities: [],
  });
  const [opportunities, setOpportunities] = useState([]);
  const [applications, setApplications] = useState([]);
  const [resources, setResources] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const [oppSearch, setOppSearch] = useState("");
  const [applyingId, setApplyingId] = useState("");

  const [resumeUrl, setResumeUrl] = useState(user.resumeUrl || "");
  const [resumeFileName, setResumeFileName] = useState(user.resumeFileName || "");
  const [savingResume, setSavingResume] = useState(false);

  const fetchStudentData = useCallback(async () => {
    const [dashRes, oppRes, appRes, resRes, notifRes] = await Promise.all([
      apiRequest("/api/student/dashboard"),
      apiRequest("/api/student/opportunities"),
      apiRequest("/api/student/applications"),
      apiRequest("/api/student/resources"),
      apiRequest("/api/student/notifications"),
    ]);
    return { dashRes, oppRes, appRes, resRes, notifRes };
  }, []);

  const applyStudentData = useCallback(
    ({ dashRes, oppRes, appRes, resRes, notifRes }) => {
      setDashboard(dashRes);
      setOpportunities(oppRes.opportunities || []);
      setApplications(appRes.applications || []);
      setResources(resRes.resources || []);
      setNotifications(notifRes.notifications || []);
      setUnreadCount(notifRes.unreadCount || 0);
    },
    []
  );

  const loadStudentData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await fetchStudentData();
      applyStudentData(result);
    } catch (err) {
      setError(err.message || "Failed to load student data.");
    } finally {
      setLoading(false);
    }
  }, [fetchStudentData, applyStudentData]);

  useEffect(() => {
    let cancelled = false;
    fetchStudentData()
      .then((result) => {
        if (!cancelled) applyStudentData(result);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Failed to load student data.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchStudentData, applyStudentData]);

  const handleApply = async (jobId) => {
    setError("");
    setActionNotice("");
    setApplyingId(jobId);
    try {
      const data = await apiRequest("/api/student/applications", {
        method: "POST",
        body: { jobId },
      });
      setActionNotice(data.message || "Application submitted!");
      await loadStudentData();
    } catch (err) {
      setError(err.message || "Could not submit application.");
    } finally {
      setApplyingId("");
    }
  };

  const handleSaveResume = async (e) => {
    e.preventDefault();
    setError("");
    setActionNotice("");
    setSavingResume(true);
    try {
      const data = await apiRequest("/api/student/profile", {
        method: "PUT",
        body: {
          name: user.name,
          resumeUrl,
          resumeFileName,
        },
      });
      onUserUpdate(data.user);
      setActionNotice("Resume details saved to your student profile.");
    } catch (err) {
      setError(err.message || "Failed to save resume details.");
    } finally {
      setSavingResume(false);
    }
  };

  const userInitial = user?.name ? user.name.trim().charAt(0).toUpperCase() : "S";

  const filteredOpportunities = opportunities.filter((job) =>
    `${job.title} ${job.company?.name || ""} ${job.location}`
      .toLowerCase()
      .includes(oppSearch.toLowerCase())
  );

  const aptitudeResources = resources.filter(
    (r) => r.category === "aptitude" || r.category === "coding"
  );
  const experienceResources = resources.filter((r) => r.category === "experience");

  const handleMarkNotificationRead = async (id) => {
    try {
      await apiRequest(`/api/student/notifications/${id}/read`, {
        method: "PATCH",
      });
      await loadStudentData();
    } catch (err) {
      setError(err.message || "Failed to update notification.");
    }
  };

  const selectSection = (id) => {
    setSection(id);
    setSidebarOpen(false);
    setError("");
    setActionNotice("");
  };

  const renderResourceSection = (title, subtitle, items, emptyText) => (
    <div className="dash-panel">
      <div className="dash-panel-head">
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
      </div>

      {items.length > 0 ? (
        <div className="dash-cards-grid">
          {items.map((item) => (
            <article className="dash-item-card" key={item._id}>
              <div className="dash-item-top">
                <span className="status-pill neutral">{item.category}</span>
                {item.companyName && <small>{item.companyName}</small>}
              </div>
              <h3>{item.title}</h3>
              {item.authorName && (
                <p className="dash-muted-line">Shared by {item.authorName}</p>
              )}
              <p className="dash-item-body">{item.summary}</p>
              {item.link && (
                <a
                  href={item.link}
                  target="_blank"
                  rel="noreferrer"
                  className="dash-link-btn"
                >
                  Open Resource <ExternalLink size={14} />
                </a>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state-card">
          <BookOpen size={26} />
          <h3>Nothing published yet</h3>
          <p>{emptyText}</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="dash-layout student-dash-theme">
      <aside className={`dash-sidebar admin-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="dash-sidebar-top admin-sidebar-header">
          <button
            type="button"
            className="dash-brand-btn"
            onClick={() => onNavigate("/")}
          >
            <CampusHireLogo
              size={38}
              subtitle="Student Placement Portal"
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

        <nav className="dash-nav" aria-label="Student sidebar">
          {STUDENT_MENU_GROUPS.map((group) => (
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
            {user.profilePhoto ? (
              <img
                src={user.profilePhoto}
                alt={user.name}
                className="admin-sidebar-avatar"
                style={{ objectFit: "cover" }}
              />
            ) : (
              <span className="admin-sidebar-avatar">{userInitial}</span>
            )}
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
              <h1>Welcome back, {user.name}!</h1>
              <p>
                {user.rollNumber ? `${user.rollNumber} • ` : ""}
                {user.branch || "Student"}
                {user.semester ? ` • ${user.semester} Sem` : ""}
                {user.passingYear ? ` • Class of ${user.passingYear}` : ""}
              </p>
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
            <button
              type="button"
              className="user-pill user-pill-btn"
              onClick={() => selectSection("profile")}
              title="Edit My Profile"
            >
              {user.profilePhoto ? (
                <img src={user.profilePhoto} alt={user.name} className="user-pill-img" />
              ) : (
                <span className="user-pill-avatar">{userInitial}</span>
              )}
              <span>{user.name}</span>
            </button>
          </div>
        </header>

        <div className="dash-content">
          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          {actionNotice && (
            <div className="workspace-success" role="status">
              <CheckCircle2 size={16} />
              {actionNotice}
            </div>
          )}

          {section === "dashboard" && (
            <>
              <div className="kpi-grid kpi-grid-5">
                <div className="kpi-card">
                  <span>Total Available Opportunities</span>
                  <strong>{dashboard.stats.totalOpportunities}</strong>
                </div>
                <div className="kpi-card accent">
                  <span>Eligible Opportunities</span>
                  <strong>{dashboard.stats.eligibleOpportunities}</strong>
                </div>
                <div className="kpi-card">
                  <span>Applications Submitted</span>
                  <strong>{dashboard.stats.applicationsSubmitted}</strong>
                </div>
                <div className="kpi-card">
                  <span>Shortlisted Applications</span>
                  <strong>{dashboard.stats.shortlistedApplications}</strong>
                </div>
                <div className="kpi-card success">
                  <span>Selected Applications</span>
                  <strong>{dashboard.stats.selectedApplications}</strong>
                </div>
              </div>

              <div className="dash-two-col">
                <div className="dash-panel">
                  <div className="dash-panel-head">
                    <div>
                      <h2>Upcoming Opportunities</h2>
                      <p>Active drives fetched from the Placement Cell.</p>
                    </div>
                    <button
                      type="button"
                      className="auth-switch-link"
                      onClick={() => selectSection("opportunities")}
                    >
                      View all
                    </button>
                  </div>

                  {loading ? (
                    <p className="dash-muted-line">Loading opportunities...</p>
                  ) : dashboard.upcomingOpportunities.length > 0 ? (
                    <div className="dash-list">
                      {dashboard.upcomingOpportunities.map((job) => (
                        <div className="dash-list-row" key={job._id}>
                          <div>
                            <strong>{job.title}</strong>
                            <span>
                              {job.company?.name || "Company"} • {job.location}
                            </span>
                          </div>
                          <span
                            className={`status-pill ${
                              job.isEligible ? "eligible" : "warning"
                            }`}
                          >
                            {job.hasApplied
                              ? "Applied"
                              : job.isEligible
                                ? "Eligible"
                                : "Check Criteria"}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="dash-muted-line">
                      No active placement drives published yet.
                    </p>
                  )}
                </div>

                <div className="dash-panel">
                  <div className="dash-panel-head">
                    <div>
                      <h2>Recent Applications</h2>
                      <p>Your latest submissions and live status.</p>
                    </div>
                    <button
                      type="button"
                      className="auth-switch-link"
                      onClick={() => selectSection("applications")}
                    >
                      View all
                    </button>
                  </div>

                  {dashboard.recentApplications.length > 0 ? (
                    <div className="dash-list">
                      {dashboard.recentApplications.map((app) => (
                        <div className="dash-list-row" key={app._id}>
                          <div>
                            <strong>{app.job?.title || "Role"}</strong>
                            <span>{app.company?.name || "Company"}</span>
                          </div>
                          <span className={`status-pill status-${app.status.toLowerCase()}`}>
                            {app.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="dash-muted-line">
                      You have not submitted any applications yet.
                    </p>
                  )}
                </div>
              </div>
            </>
          )}

          {section === "profile" && (
            <ProfileWorkspace
              key={user.id || user.email}
              user={user}
              onUserUpdate={onUserUpdate}
              embedded
            />
          )}

          {section === "resume" && (
            <div className="dash-panel">
              <div className="dash-panel-head">
                <div>
                  <h2>Resume Management</h2>
                  <p>
                    Link your latest verified resume so recruiters and the Placement
                    Cell always receive the right version.
                  </p>
                </div>
              </div>

              <form className="workspace-form" onSubmit={handleSaveResume}>
                <div className="workspace-form-grid">
                  <label className="auth-field">
                    <span>Resume Document Label</span>
                    <div className="auth-input-wrap">
                      <FileText size={16} />
                      <input
                        type="text"
                        value={resumeFileName}
                        onChange={(e) => setResumeFileName(e.target.value)}
                        placeholder="e.g. Anshika_Tiwari_Resume_2026.pdf"
                      />
                    </div>
                  </label>

                  <label className="auth-field">
                    <span>Resume Link (Google Drive / Portfolio PDF URL)</span>
                    <div className="auth-input-wrap">
                      <ExternalLink size={16} />
                      <input
                        type="url"
                        value={resumeUrl}
                        onChange={(e) => setResumeUrl(e.target.value)}
                        placeholder="https://drive.google.com/file/..."
                      />
                    </div>
                  </label>
                </div>

                <div className="workspace-form-actions">
                  {user.resumeUrl && (
                    <a
                      href={user.resumeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="secondary-btn"
                    >
                      Preview Saved Resume
                    </a>
                  )}
                  <button
                    type="submit"
                    className="workspace-save-btn"
                    disabled={savingResume}
                  >
                    {savingResume ? "Saving..." : "Save Resume Details"}
                  </button>
                </div>
              </form>
            </div>
          )}

          {section === "opportunities" && (
            <div className="dash-panel">
              <div className="dash-panel-head">
                <div>
                  <h2>Placement Opportunities</h2>
                  <p>Explore active roles, verify eligibility, and submit applications.</p>
                </div>
                <div className="dash-search-inline">
                  <Search size={16} />
                  <input
                    value={oppSearch}
                    onChange={(e) => setOppSearch(e.target.value)}
                    placeholder="Filter roles or companies..."
                  />
                </div>
              </div>

              {filteredOpportunities.length > 0 ? (
                <div className="dash-cards-grid">
                  {filteredOpportunities.map((job) => (
                    <article className="dash-item-card" key={job._id}>
                      <div className="dash-item-top">
                        <span className="status-pill neutral">{job.type}</span>
                        <span
                          className={`ch-badge ${getStatusBadgeClass(
                            job.eligibilityStatus ||
                              (job.isEligible ? "Eligible" : "Not Eligible")
                          )}`}
                        >
                          {job.eligibilityStatus ||
                            (job.isEligible ? "Eligible" : "Not Eligible")}
                        </span>
                      </div>
                      <h3>{job.title}</h3>
                      <p className="dash-muted-line">
                        {job.company?.name || "Company"} • {job.location}
                        {job.ctcOrStipend ? ` • ${job.ctcOrStipend}` : ""}
                      </p>
                      {job.driveTitle && (
                        <p className="dash-muted-line">Drive: {job.driveTitle}</p>
                      )}
                      <p className="dash-item-body">{job.eligibilityReason}</p>
                      {job.description && (
                        <p className="dash-item-body">{job.description}</p>
                      )}

                      {job.hasApplied ? (
                        <span className="status-pill status-applied">
                          Applied ({job.applicationStatus})
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="workspace-save-btn"
                          disabled={
                            job.eligibilityStatus === "Not Eligible" ||
                            applyingId === job._id
                          }
                          onClick={() => handleApply(job._id)}
                        >
                          {applyingId === job._id
                            ? "Submitting..."
                            : job.eligibilityStatus === "Not Eligible"
                              ? "Criteria Not Met"
                              : "Apply Now"}
                        </button>
                      )}
                    </article>
                  ))}
                </div>
              ) : (
                <div className="empty-state-card">
                  <BriefcaseBusiness size={26} />
                  <h3>No opportunities match your filter</h3>
                  <p>Check back soon or ask the Placement Cell to publish drives.</p>
                </div>
              )}
            </div>
          )}

          {section === "companies" && (
            <CareerOpportunitiesHub
              user={user}
              initialTab="companies"
              onApplied={loadStudentData}
            />
          )}

          {section === "applications" && (
            <div className="dash-panel">
              <div className="dash-panel-head">
                <div>
                  <h2>My Applications</h2>
                  <p>Track every application submitted from your student account.</p>
                </div>
              </div>

              {applications.length > 0 ? (
                <div className="dash-table-wrap">
                  <table className="dash-table">
                    <thead>
                      <tr>
                        <th>Role</th>
                        <th>Company</th>
                        <th>Type</th>
                        <th>Applied On</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {applications.map((app) => (
                        <tr key={app._id}>
                          <td>{app.job?.title || "—"}</td>
                          <td>{app.company?.name || "—"}</td>
                          <td>{app.job?.type || "—"}</td>
                          <td>
                            {new Date(app.createdAt).toLocaleDateString()}
                          </td>
                          <td>
                            <span
                              className={`status-pill status-${app.status.toLowerCase()}`}
                            >
                              {app.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-state-card">
                  <Target size={26} />
                  <h3>No applications submitted yet</h3>
                  <p>Visit Placement Opportunities to apply to eligible roles.</p>
                </div>
              )}
            </div>
          )}

          {section === "interview" && (
            <InterviewPreparationHub user={user} />
          )}

          {section === "aptitude" &&
            renderResourceSection(
              "Aptitude & Coding Resources",
              "Practice sheets, DSA topics, and aptitude sets for online assessments.",
              aptitudeResources,
              "No aptitude or coding resources have been added yet."
            )}

          {section === "experiences" &&
            renderResourceSection(
              "Placement Experiences",
              "Real interview rounds and tips shared from campus drives.",
              experienceResources,
              "No placement experience stories have been published yet."
            )}

          {section === "notifications" && (
            <div className="dash-panel">
              <div className="dash-panel-head">
                <div>
                  <h2>Notifications ({unreadCount} unread)</h2>
                  <p>
                    Live updates on your career interests, newly published roles,
                    status remarks, and approaching deadlines.
                  </p>
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => handleMarkNotificationRead("all")}
                  >
                    Mark All Read
                  </button>
                )}
              </div>

              {notifications.length > 0 ? (
                <div className="dash-list">
                  {notifications.map((note) => (
                    <div
                      className={`dash-list-row ${
                        !note.isRead ? "ch-notif-unread" : ""
                      }`}
                      key={note._id}
                    >
                      <div>
                        <strong>{note.title}</strong>
                        <span>{note.message}</span>
                      </div>
                      <div className="ch-row-actions">
                        <small>
                          {note.createdAt
                            ? new Date(note.createdAt).toLocaleString()
                            : ""}
                        </small>
                        {!note.isRead && !note.isVirtual && (
                          <button
                            type="button"
                            className="secondary-btn"
                            onClick={() => handleMarkNotificationRead(note._id)}
                          >
                            Mark Read
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state-card">
                  <Bell size={26} />
                  <h3>You are all caught up</h3>
                  <p>
                    Career interest updates, new verified roles, and deadlines will
                    appear here.
                  </p>
                </div>
              )}
            </div>
          )}

          {section === "settings" && (
            <AccountSettings
              user={user}
              onUserUpdate={onUserUpdate}
              onEditProfile={() => selectSection("profile")}
              onLogout={onLogout}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default StudentDashboard;
