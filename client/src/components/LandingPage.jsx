import { useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  ChevronDown,
  FileText,
  GraduationCap,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { apiRequest } from "../api/client";
import ThemeToggle from "./ThemeToggle";
import CampusHireLogo from "./CampusHireLogo";
import CompanyLogoBadge from "./career-hub/CompanyLogoBadge";

/**
 * Public CampusHire landing page with dual-portal login selector (Student / Admin).
 */
function LandingPage({ user, onNavigate, onLogout, theme, onThemeChange }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [loginPickerOpen, setLoginPickerOpen] = useState(false);
  const [navContracted, setNavContracted] = useState(false);
  const [search, setSearch] = useState("");
  const [overview, setOverview] = useState({
    opportunities: [],
    companies: [],
    resources: [],
  });
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [contactForm, setContactForm] = useState({
    name: "",
    email: "",
    message: "",
  });
  const [contactSent, setContactSent] = useState(false);

  useEffect(() => {
    let cancelled = false;
    apiRequest("/api/public/overview")
      .then((data) => {
        if (!cancelled) {
          setOverview({
            opportunities: data.opportunities || [],
            companies: data.companies || [],
            resources: data.resources || [],
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingOverview(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredOpportunities = overview.opportunities.filter((job) => {
    const companyName = job.company?.name || "";
    return `${companyName} ${job.title} ${job.location}`
      .toLowerCase()
      .includes(search.toLowerCase());
  });

  const userInitial = user?.name ? user.name.trim().charAt(0).toUpperCase() : "S";
  const dashboardPath =
    user?.role === "admin" ? "/admin/dashboard" : "/student/dashboard";

  const handlePortalChoice = (path) => {
    setLoginPickerOpen(false);
    setMenuOpen(false);
    onNavigate(path);
  };

  const handleContactSubmit = (e) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.message.trim()) {
      return;
    }
    setContactSent(true);
    setContactForm({ name: "", email: "", message: "" });
  };

  useEffect(() => {
    const handleScroll = () => {
      setNavContracted(window.scrollY > 36);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="app">
      <nav className={`navbar ${navContracted ? "is-contracted" : "is-expanded"}`}>
        <a href="#home" className="brand" onClick={() => setMenuOpen(false)}>
          <CampusHireLogo size={navContracted ? 32 : 38} />
        </a>

        <button
          type="button"
          className="mobile-menu"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation menu"
        >
          {menuOpen ? <X /> : <Menu />}
        </button>

        <div className={`nav-links ${menuOpen ? "show-menu" : ""}`}>
          <a href="#home" onClick={() => setMenuOpen(false)}>Home</a>
          <a href="#about" onClick={() => setMenuOpen(false)}>About Us</a>
          <a href="#opportunities" onClick={() => setMenuOpen(false)}>Opportunities</a>
          <a href="#companies" onClick={() => setMenuOpen(false)}>Companies</a>

          <div className="mobile-auth-actions">
            <ThemeToggle theme={theme} onThemeChange={onThemeChange} />
            {user ? (
              <>
                <button
                  type="button"
                  className="user-pill user-pill-btn"
                  onClick={() => handlePortalChoice(dashboardPath)}
                >
                  {user.profilePhoto ? (
                    <img src={user.profilePhoto} alt={user.name} className="user-pill-img" />
                  ) : (
                    <span className="user-pill-avatar">{userInitial}</span>
                  )}
                  <span>{user.name}</span>
                </button>
                <button type="button" className="logout-btn" onClick={onLogout}>
                  <LogOut size={15} />
                  Logout
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="login-btn"
                  onClick={() => handlePortalChoice("/student/login")}
                >
                  Student Login
                </button>
                <button
                  type="button"
                  className="signup-btn"
                  onClick={() => handlePortalChoice("/admin/login")}
                >
                  Admin Login
                </button>
              </>
            )}
          </div>
        </div>

        <div className="nav-actions">
          <ThemeToggle theme={theme} onThemeChange={onThemeChange} />
          {user ? (
            <>
              <button
                type="button"
                className="user-pill user-pill-btn"
                onClick={() => handlePortalChoice(dashboardPath)}
                title="Open Portal"
              >
                {user.profilePhoto ? (
                  <img src={user.profilePhoto} alt={user.name} className="user-pill-img" />
                ) : (
                  <span className="user-pill-avatar">{userInitial}</span>
                )}
                <span>{user.name}</span>
              </button>
              <button type="button" className="logout-btn" onClick={onLogout}>
                <LogOut size={15} />
                Logout
              </button>
            </>
          ) : (
            <div className="login-dropdown-wrap">
              <button
                type="button"
                className="signup-btn"
                onClick={() => setLoginPickerOpen((prev) => !prev)}
                aria-expanded={loginPickerOpen}
              >
                Login
                <ChevronDown size={16} />
              </button>

              {loginPickerOpen && (
                <div className="login-portal-menu" role="menu">
                  <div className="login-portal-title">Choose Login Portal</div>
                  <button
                    type="button"
                    role="menuitem"
                    className="portal-option student"
                    onClick={() => handlePortalChoice("/student/login")}
                  >
                    <GraduationCap size={18} />
                    <div>
                      <strong>Student Login</strong>
                      <span>Access opportunities, profile &amp; applications</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="portal-option admin"
                    onClick={() => handlePortalChoice("/admin/login")}
                  >
                    <ShieldCheck size={18} />
                    <div>
                      <strong>Admin Login</strong>
                      <span>Placement cell &amp; drive management</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    className="portal-register-link"
                    onClick={() => handlePortalChoice("/student/register")}
                  >
                    New student? Register here <ArrowRight size={14} />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </nav>

      <main>
        <section className="hero" id="home">
          <div className="hero-content">
            <div className="announcement">
              <Sparkles size={15} />
              UNIVERSITY PLACEMENT &amp; RECRUITMENT PLATFORM
            </div>

            <h1>
              Your campus journey.
              <br />
              Your career.
              <br />
              <span>One platform.</span>
            </h1>

            <p>
              CampusHire connects students, recruiting companies, and the
              university placement cell in one structured portal—from drive
              discovery to final selection.
            </p>

            <div className="hero-actions">
              {user ? (
                <button
                  type="button"
                  className="primary-btn"
                  onClick={() => onNavigate(dashboardPath)}
                >
                  Open {user.role === "admin" ? "Admin" : "Student"} Dashboard
                  <ArrowRight size={18} />
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={() => onNavigate("/student/login")}
                  >
                    Student Login
                    <ArrowRight size={18} />
                  </button>
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => onNavigate("/student/register")}
                  >
                    Student Registration
                  </button>
                  <button
                    type="button"
                    className="secondary-btn admin-outline-btn"
                    onClick={() => onNavigate("/admin/login")}
                  >
                    <ShieldCheck size={16} />
                    Admin Portal
                  </button>
                </>
              )}
            </div>

            <div className="hero-trust">
              <span>
                <CheckCircle2 size={16} />
                Role-separated portals
              </span>
              <span>
                <CheckCircle2 size={16} />
                Real-time eligibility checks
              </span>
              <span>
                <CheckCircle2 size={16} />
                Verified campus drives
              </span>
            </div>
          </div>

          <div className="dashboard-preview">
            <div className="dashboard-header">
              <div className="dashboard-brand">
                <GraduationCap size={20} />
                CampusHire Portal
              </div>
              <div className="dashboard-icons">
                <Search size={18} />
                <div className="profile-circle">
                  {user?.profilePhoto ? (
                    <img src={user.profilePhoto} alt={user.name} className="profile-circle-img" />
                  ) : (
                    userInitial
                  )}
                </div>
              </div>
            </div>

            <div className="dashboard-welcome">
              <div>
                <span>LIVE PLATFORM OVERVIEW</span>
                <h2>
                  {user
                    ? `Welcome back, ${user.name.split(/\s+/)[0]}!`
                    : "Structured Campus Hiring"}
                </h2>
                <p>
                  Live counts from MongoDB Atlas across active drives and partners.
                </p>
              </div>
              <div className="welcome-symbol">
                <GraduationCap size={32} />
              </div>
            </div>

            <div className="dashboard-stats">
              <div className="dashboard-stat">
                <span><BriefcaseBusiness /></span>
                <small>Active Roles</small>
                <strong>{overview.opportunities.length}</strong>
              </div>
              <div className="dashboard-stat">
                <span><Building2 /></span>
                <small>Companies</small>
                <strong>{overview.companies.length}</strong>
              </div>
              <div className="dashboard-stat">
                <span><BookOpen /></span>
                <small>Prep Guides</small>
                <strong>{overview.resources.length}</strong>
              </div>
            </div>

            <div className="dashboard-footer">
              <CheckCircle2 size={17} />
              Public portal stays open; dashboards are protected by JWT &amp; RBAC.
            </div>
          </div>
        </section>

        <section className="section" id="about">
          <div className="section-heading">
            <span className="eyebrow">ABOUT US</span>
            <h2>Built for students and university placement cells.</h2>
            <p>
              CampusHire replaces scattered spreadsheets and emails with separate,
              role-verified workspaces for students and placement administrators.
            </p>
          </div>

          <div className="feature-grid">
            <div className="feature-card">
              <UserCheck />
              <h3>Dedicated Student Portal</h3>
              <p>
                Students register with their university roll number, check eligibility,
                manage resumes, and track applications.
              </p>
            </div>
            <div className="feature-card">
              <ShieldCheck />
              <h3>Controlled Admin Portal</h3>
              <p>
                Placement officers manage companies, drives, shortlists, selections,
                and preparation materials securely.
              </p>
            </div>
            <div className="feature-card">
              <Target />
              <h3>Eligibility Matching</h3>
              <p>
                Compare CGPA, branch, and passing year requirements automatically
                before submitting an application.
              </p>
            </div>
            <div className="feature-card">
              <FileText />
              <h3>Preparation &amp; Insights</h3>
              <p>
                Access interview prep guides, aptitude resources, and real placement
                experiences curated by your campus.
              </p>
            </div>
          </div>
        </section>

        <section className="section opportunities-section" id="opportunities">
          <div className="section-heading">
            <span className="eyebrow">PLACEMENT OPPORTUNITIES</span>
            <h2>Active campus roles and drives.</h2>
            <p>
              Browse open opportunities published by the placement cell. Log in as a
              student to check your eligibility and apply.
            </p>
          </div>

          <div className="search-box">
            <Search size={20} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company, role, or location..."
            />
          </div>

          {loadingOverview ? (
            <p className="no-results">Loading active placement opportunities...</p>
          ) : filteredOpportunities.length > 0 ? (
            <div className="job-grid">
              {filteredOpportunities.map((job) => (
                <article className="job-card" key={job._id}>
                  <div className="job-top">
                    <CompanyLogoBadge
                      company={
                        job.company || { name: job.title || "Company" }
                      }
                    />
                    <span className="job-type">{job.type}</span>
                  </div>
                  <h3>{job.title}</h3>
                  <strong>{job.company?.name || "Partner Company"}</strong>
                  <p>
                    {job.location}
                    {job.ctcOrStipend ? ` • ${job.ctcOrStipend}` : ""}
                  </p>
                  <button
                    type="button"
                    className="job-button"
                    onClick={() =>
                      onNavigate(
                        user?.role === "student" ? "/student/dashboard" : "/student/login"
                      )
                    }
                  >
                    {user?.role === "student" ? "Apply in Dashboard" : "Student Login to Apply"}
                    <ArrowRight size={16} />
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state-card">
              <BriefcaseBusiness size={28} />
              <h3>No active opportunities published yet</h3>
              <p>
                Placement Cell administrators can add companies and placement drives
                from the Admin Dashboard.
              </p>
            </div>
          )}
        </section>

        <section className="section" id="companies">
          <div className="section-heading">
            <span className="eyebrow">RECRUITING PARTNERS</span>
            <h2>Participating Companies</h2>
            <p>Organizations actively collaborating with the university placement cell.</p>
          </div>

          {overview.companies.length > 0 ? (
            <div className="company-grid">
              {overview.companies.map((company) => (
                <div className="company-card" key={company._id}>
                  <div className="company-card-head">
                    <CompanyLogoBadge company={company} />
                    <div>
                      <h3>{company.name}</h3>
                      <span>{company.industry || "Technology"}</span>
                    </div>
                  </div>
                  <p className="company-meta">
                    <MapPin size={14} />
                    {company.location || "Multiple Locations"}
                    {company.packageRange ? ` • ${company.packageRange}` : ""}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state-card">
              <Building2 size={28} />
              <h3>No partner companies listed yet</h3>
              <p>Registered recruiting partners will appear here once added by an admin.</p>
            </div>
          )}
        </section>

        <section className="section opportunities-section" id="resources">
          <div className="section-heading">
            <span className="eyebrow">PREPARATION RESOURCES</span>
            <h2>Get placement-ready.</h2>
            <p>
              Curated aptitude practice, coding guides, and senior placement experiences.
            </p>
          </div>

          {overview.resources.length > 0 ? (
            <div className="job-grid">
              {overview.resources.map((item) => (
                <article className="job-card" key={item._id}>
                  <div className="job-top">
                    <span className="job-type">{item.category}</span>
                    {item.companyName && <small>{item.companyName}</small>}
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.summary}</p>
                </article>
              ))}
            </div>
          ) : (
            <div className="feature-grid">
              <div className="feature-card">
                <BookOpen />
                <h3>Interview Preparation</h3>
                <p>Core CS, system design, and HR round checklists inside your student portal.</p>
              </div>
              <div className="feature-card">
                <Target />
                <h3>Aptitude &amp; Coding</h3>
                <p>Structured DSA and quantitative aptitude topics curated for campus drives.</p>
              </div>
              <div className="feature-card">
                <Users />
                <h3>Placement Experiences</h3>
                <p>Read round-by-round experiences shared by placed seniors.</p>
              </div>
              <div className="feature-card">
                <GraduationCap />
                <h3>Resume Readiness</h3>
                <p>Keep your resume link and academic profile ready before deadlines.</p>
              </div>
            </div>
          )}
        </section>

        <section className="section" id="contact">
          <div className="contact-grid">
            <div className="contact-info">
              <span className="eyebrow">CONTACT US</span>
              <h2>Reach the Placement Cell</h2>
              <p>
                Questions about drive eligibility, company onboarding, or student
                account verification? Send a note directly to the CampusHire team.
              </p>
              <div className="contact-details">
                <div>
                  <Mail size={17} />
                  <span>placementcell@campushire.edu</span>
                </div>
                <div>
                  <MapPin size={17} />
                  <span>Training &amp; Placement Office, Main Academic Block</span>
                </div>
              </div>
            </div>

            <form className="contact-form-card" onSubmit={handleContactSubmit}>
              {contactSent && (
                <div className="workspace-success">
                  <CheckCircle2 size={16} />
                  Inquiry noted! The Placement Cell will respond to your email.
                </div>
              )}
              <label className="auth-field">
                <span>Your Name</span>
                <div className="auth-input-wrap">
                  <input
                    type="text"
                    value={contactForm.name}
                    onChange={(e) =>
                      setContactForm((p) => ({ ...p, name: e.target.value }))
                    }
                    placeholder="Enter your name"
                    required
                  />
                </div>
              </label>
              <label className="auth-field">
                <span>Email Address</span>
                <div className="auth-input-wrap">
                  <input
                    type="email"
                    value={contactForm.email}
                    onChange={(e) =>
                      setContactForm((p) => ({ ...p, email: e.target.value }))
                    }
                    placeholder="you@university.edu"
                    required
                  />
                </div>
              </label>
              <label className="auth-field">
                <span>Message</span>
                <textarea
                  className="workspace-textarea"
                  rows={3}
                  value={contactForm.message}
                  onChange={(e) =>
                    setContactForm((p) => ({ ...p, message: e.target.value }))
                  }
                  placeholder="How can the placement cell help?"
                  required
                />
              </label>
              <button type="submit" className="primary-btn">
                Send Message
                <ArrowRight size={16} />
              </button>
            </form>
          </div>
        </section>
      </main>

      <footer className="footer">
        <a href="#home" className="brand">
          <CampusHireLogo size={36} />
        </a>
        <div className="footer-links">
          <button type="button" onClick={() => onNavigate("/student/login")}>
            Student Login
          </button>
          <button type="button" onClick={() => onNavigate("/student/register")}>
            Student Registration
          </button>
          <button type="button" onClick={() => onNavigate("/admin/login")}>
            Admin Login
          </button>
        </div>
        <span>© 2026 CampusHire. University Placement Management Platform.</span>
      </footer>
    </div>
  );
}

export default LandingPage;
