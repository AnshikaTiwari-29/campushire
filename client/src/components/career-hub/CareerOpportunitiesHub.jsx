import { useCallback, useEffect, useState } from "react";
import {
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Filter,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { apiRequest } from "../../api/client";
import {
  DEGREE_OPTIONS,
  INDUSTRIES,
  getInitials,
  getStatusBadgeClass,
} from "./careerConstants";
import CompanyProfileView from "./CompanyProfileView";
import RegisterInterestModal from "./RegisterInterestModal";

/**
 * Multidisciplinary "Explore Career Opportunities" hub replacing Eligible Companies.
 * Supports: 17-industry filter, role/skill/location/degree search, 4 real DB KPIs,
 * All Companies, Available Opportunities (role-level eligibility), and My Career Interests.
 */
function CareerOpportunitiesHub({ user, initialTab = "companies", onApplied }) {
  const [activeTab, setActiveTab] = useState(initialTab); // companies | opportunities | interests
  const [selectedSlug, setSelectedSlug] = useState("");
  const [modalCompany, setModalCompany] = useState(null);
  const [editingInterest, setEditingInterest] = useState(null);

  const [companies, setCompanies] = useState([]);
  const [stats, setStats] = useState({
    totalCompanies: 0,
    availableOpportunities: 0,
    companiesFollowed: 0,
    interestRegistrations: 0,
  });
  const [opportunities, setOpportunities] = useState([]);
  const [interests, setInterests] = useState([]);

  // Filters
  const [search, setSearch] = useState("");
  const [industry, setIndustry] = useState("All");
  const [locationFilter, setLocationFilter] = useState("");
  const [oppTypeFilter, setOppTypeFilter] = useState("");
  const [degreeFilter, setDegreeFilter] = useState("");
  const [onlyEligibleOpp, setOnlyEligibleOpp] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [applyingId, setApplyingId] = useState("");

  const loadCompaniesAndInterests = useCallback(async () => {
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (industry && industry !== "All") params.set("industry", industry);
    if (locationFilter.trim()) params.set("location", locationFilter.trim());
    if (oppTypeFilter) params.set("opportunityType", oppTypeFilter);
    if (degreeFilter) params.set("qualification", degreeFilter);

    const [compData, intData, oppData] = await Promise.all([
      apiRequest(`/api/v1/companies?${params.toString()}`),
      apiRequest("/api/v1/company-interests"),
      apiRequest(
        `/api/v1/opportunities?${new URLSearchParams({
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(oppTypeFilter ? { type: oppTypeFilter } : {}),
          ...(locationFilter.trim() ? { location: locationFilter.trim() } : {}),
        }).toString()}`
      ),
    ]);

    setCompanies(compData.companies || []);
    setStats(
      compData.stats || {
        totalCompanies: (compData.companies || []).length,
        availableOpportunities: (oppData.opportunities || []).length,
        companiesFollowed: 0,
        interestRegistrations: (intData.interests || []).length,
      }
    );
    setInterests(intData.interests || []);
    setOpportunities(oppData.opportunities || []);
  }, [search, industry, locationFilter, oppTypeFilter, degreeFilter]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        await loadCompaniesAndInterests();
      } catch (err) {
        if (active) setError(err.message || "Failed to load career directory.");
      } finally {
        if (active) setLoading(false);
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [loadCompaniesAndInterests]);

  const interestByCompanyId = new Map(
    interests
      .filter((i) => !["Withdrawn", "Closed"].includes(i.status))
      .map((i) => [String(i.company?._id || i.company), i])
  );

  const handleWithdrawInterest = async (interestId) => {
    setError("");
    setNotice("");
    try {
      const data = await apiRequest(
        `/api/v1/company-interests/${interestId}/withdraw`,
        { method: "PATCH" }
      );
      setNotice(data.message || "Interest registration withdrawn.");
      await loadCompaniesAndInterests();
    } catch (err) {
      setError(err.message || "Could not withdraw interest.");
    }
  };

  const handleApplyJob = async (jobId) => {
    setApplyingId(jobId);
    setError("");
    setNotice("");
    try {
      const data = await apiRequest("/api/student/applications", {
        method: "POST",
        body: { jobId },
      });
      setNotice(data.message || "Application submitted successfully!");
      await loadCompaniesAndInterests();
      onApplied?.();
    } catch (err) {
      setError(err.message || "Could not submit application.");
    } finally {
      setApplyingId("");
    }
  };

  if (selectedSlug) {
    return (
      <CompanyProfileView
        companySlugOrId={selectedSlug}
        user={user}
        onBack={() => setSelectedSlug("")}
        onInterestChanged={loadCompaniesAndInterests}
        onApplied={onApplied}
      />
    );
  }

  const displayedOpportunities = onlyEligibleOpp
    ? opportunities.filter((o) => o.eligibilityStatus !== "Not Eligible")
    : opportunities;

  return (
    <div className="ch-hub-shell">
      {/* Header & Banner */}
      <div className="dash-panel ch-banner-panel">
        <div className="ch-banner-head">
          <div>
            <span className="ch-banner-kicker">Multidisciplinary Career Hub</span>
            <h1>Explore Career Opportunities</h1>
            <p className="ch-banner-subtitle">
              Discover organizations, explore career paths and find opportunities
              that match your interests, qualifications and skills.
            </p>
          </div>
          <div className="ch-banner-cta-box">
            <strong>Find Companies That Match Your Ambition</strong>
            <span>
              Open across B.Tech, BCA/MCA, BBA/MBA, B.Com, BA, B.Sc, B.Pharm,
              B.Des, BHM, B.Ed, and Diploma streams.
            </span>
          </div>
        </div>

        {/* 4 Real DB KPI Cards */}
        <div className="ch-kpi-grid">
          <div className="ch-kpi-card">
            <span>Total Listed Companies</span>
            <strong>{stats.totalCompanies}</strong>
          </div>
          <div className="ch-kpi-card">
            <span>Available Opportunities</span>
            <strong>{stats.availableOpportunities}</strong>
          </div>
          <div className="ch-kpi-card">
            <span>Companies Followed</span>
            <strong>{stats.companiesFollowed}</strong>
          </div>
          <div className="ch-kpi-card">
            <span>Interest Registrations</span>
            <strong>{stats.interestRegistrations}</strong>
          </div>
        </div>
      </div>

      {error && <div className="dash-alert error">{error}</div>}
      {notice && <div className="dash-alert success">{notice}</div>}

      {/* Top Hub Tabs */}
      <div className="ch-tab-bar">
        <button
          type="button"
          className={`ch-tab-btn ${activeTab === "companies" ? "active" : ""}`}
          onClick={() => setActiveTab("companies")}
        >
          <Building2 size={16} />
          Company Directory ({companies.length})
        </button>
        <button
          type="button"
          className={`ch-tab-btn ${activeTab === "opportunities" ? "active" : ""}`}
          onClick={() => setActiveTab("opportunities")}
        >
          <BriefcaseBusiness size={16} />
          Available Opportunities ({opportunities.length})
        </button>
        <button
          type="button"
          className={`ch-tab-btn ${activeTab === "interests" ? "active" : ""}`}
          onClick={() => setActiveTab("interests")}
        >
          <Sparkles size={16} />
          My Career Interests ({interests.length})
        </button>
      </div>

      {/* Filter & Search Bar */}
      {activeTab !== "interests" && (
        <div className="dash-panel ch-filter-panel">
          <div className="ch-filter-controls">
            <div className="dash-search-box ch-search-wide">
              <Search size={16} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by company name, career role, or skill..."
              />
            </div>

            <div className="ch-select-wrap">
              <MapPin size={15} />
              <input
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                placeholder="City / Location"
              />
            </div>

            <select
              className="dash-select"
              value={oppTypeFilter}
              onChange={(e) => setOppTypeFilter(e.target.value)}
            >
              <option value="">All Opportunity Types</option>
              <option value="Full-time">Full-time</option>
              <option value="Internship">Internship</option>
              <option value="Part-time">Part-time</option>
            </select>

            <select
              className="dash-select"
              value={degreeFilter}
              onChange={(e) => setDegreeFilter(e.target.value)}
            >
              <option value="">All Academic Qualifications</option>
              {DEGREE_OPTIONS.map((deg) => (
                <option key={deg} value={deg}>
                  {deg}
                </option>
              ))}
            </select>

            {activeTab === "opportunities" && (
              <label className="ch-check-toggle">
                <input
                  type="checkbox"
                  checked={onlyEligibleOpp}
                  onChange={(e) => setOnlyEligibleOpp(e.target.checked)}
                />
                <span>Hide Not Eligible</span>
              </label>
            )}
          </div>

          {activeTab === "companies" && (
            <div className="ch-industry-strip" aria-label="Filter by industry">
              <button
                type="button"
                className={`ch-ind-pill ${industry === "All" ? "active" : ""}`}
                onClick={() => setIndustry("All")}
              >
                <Filter size={13} /> All Industries
              </button>
              {INDUSTRIES.map((ind) => (
                <button
                  key={ind}
                  type="button"
                  className={`ch-ind-pill ${industry === ind ? "active" : ""}`}
                  onClick={() => setIndustry(ind)}
                >
                  {ind}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 1: COMPANIES DIRECTORY */}
      {activeTab === "companies" && (
        <div className="ch-directory-body">
          {loading ? (
            <div className="dash-panel ch-loading-box">
              <Loader2 size={22} className="spin" />
              <span>Loading organizations...</span>
            </div>
          ) : companies.length > 0 ? (
            <div className="ch-company-grid">
              {companies.map((company) => {
                const activeReg = interestByCompanyId.get(String(company._id));
                return (
                  <article className="ch-company-card" key={company._id}>
                    <div className="ch-card-top">
                      <div
                        className="ch-company-logo"
                        style={{ background: company.brandColor || "#0d9488" }}
                      >
                        {company.logoUrl ? (
                          <img
                            src={company.logoUrl}
                            alt={`${company.name} logo`}
                          />
                        ) : (
                          <span>{getInitials(company.name)}</span>
                        )}
                      </div>
                      <div className="ch-card-badges">
                        <span className="ch-industry-pill">{company.industry}</span>
                        {company.openOpportunitiesCount > 0 && (
                          <span className="ch-badge ch-badge-success">
                            {company.openOpportunitiesCount} Open
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="ch-card-title-row">
                      <h3>{company.name}</h3>
                      {company.location && (
                        <span className="ch-loc-text">
                          <MapPin size={13} /> {company.location}
                        </span>
                      )}
                    </div>

                    <p className="ch-card-desc">
                      {company.description ||
                        "Explore career paths and academic backgrounds relevant to this organization."}
                    </p>

                    <div className="ch-card-subsection">
                      <small>Career Areas</small>
                      <div className="ch-mini-tags">
                        {(company.careerAreas || []).slice(0, 4).map((area) => (
                          <span key={area} className="ch-mini-tag">
                            {area}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="ch-card-subsection">
                      <small>Relevant Academic Backgrounds</small>
                      <div className="ch-mini-tags">
                        {(company.relevantBackgrounds || [])
                          .slice(0, 4)
                          .map((bg) => (
                            <span key={bg} className="ch-mini-tag bg">
                              {bg}
                            </span>
                          ))}
                      </div>
                    </div>

                    <div className="ch-card-footer">
                      <button
                        type="button"
                        className="secondary-btn"
                        onClick={() =>
                          setSelectedSlug(company.slug || company._id)
                        }
                      >
                        Explore Company
                      </button>

                      {activeReg ? (
                        <button
                          type="button"
                          className="primary-btn ch-registered-btn"
                          onClick={() => {
                            setEditingInterest(activeReg);
                            setModalCompany(company);
                          }}
                        >
                          <CheckCircle2 size={15} />
                          {activeReg.status}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="primary-btn"
                          onClick={() => {
                            setEditingInterest(null);
                            setModalCompany(company);
                          }}
                        >
                          Register Interest
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="empty-state-card">
              <Building2 size={28} />
              <h3>No Companies Match These Filters</h3>
              <p>Try clearing the industry, degree, or search filter.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: AVAILABLE OPPORTUNITIES */}
      {activeTab === "opportunities" && (
        <div className="dash-panel">
          <div className="dash-panel-head">
            <div>
              <h2>Verified Available Opportunities ({displayedOpportunities.length})</h2>
              <p>
                Real verified internships and full-time openings published by the
                CampusHire Placement Cell with role-level eligibility.
              </p>
            </div>
          </div>

          {displayedOpportunities.length > 0 ? (
            <div className="ch-opp-list">
              {displayedOpportunities.map((job) => (
                <div className="ch-opp-card" key={job._id}>
                  <div className="ch-opp-top">
                    <div>
                      <div className="ch-pill-row">
                        <span className="ch-industry-pill">
                          {job.company?.name || "Organization"}
                        </span>
                        <span className="ch-badge ch-badge-neutral">
                          {job.type}
                        </span>
                        <span
                          className={`ch-badge ${getStatusBadgeClass(
                            job.eligibilityStatus
                          )}`}
                        >
                          {job.eligibilityStatus}
                        </span>
                      </div>
                      <h3>{job.title}</h3>
                      <span className="ch-opp-sub">
                        {job.location}
                        {job.ctcOrStipend ? ` • ${job.ctcOrStipend}` : ""}
                        {job.deadline
                          ? ` • Deadline: ${new Date(
                              job.deadline
                            ).toLocaleDateString()}`
                          : ""}
                      </span>
                    </div>

                    <div className="ch-opp-actions">
                      {job.company?._id && (
                        <button
                          type="button"
                          className="secondary-btn"
                          onClick={() =>
                            setSelectedSlug(job.company.slug || job.company._id)
                          }
                        >
                          View Company
                        </button>
                      )}
                      {job.officialApplyUrl && (
                        <a
                          href={job.officialApplyUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="secondary-btn ch-link-btn"
                        >
                          Official Portal <ExternalLink size={13} />
                        </a>
                      )}
                      <button
                        type="button"
                        className="primary-btn"
                        disabled={
                          job.hasApplied ||
                          job.eligibilityStatus === "Not Eligible" ||
                          applyingId === job._id
                        }
                        onClick={() => handleApplyJob(job._id)}
                      >
                        {job.hasApplied
                          ? `Applied (${job.applicationStatus || "Submitted"})`
                          : applyingId === job._id
                            ? "Submitting..."
                            : job.eligibilityStatus === "Not Eligible"
                              ? "Not Eligible"
                              : "Apply Now"}
                      </button>
                    </div>
                  </div>

                  {job.description && <p className="ch-opp-desc">{job.description}</p>}

                  <div className="ch-opp-criteria">
                    <span>
                      <strong>Eligibility:</strong> {job.eligibilityReason}
                    </span>
                    {job.acceptedDegrees?.length > 0 && (
                      <span>
                        <strong>Accepted Degrees:</strong>{" "}
                        {job.acceptedDegrees.join(", ")}
                      </span>
                    )}
                    {job.acceptedStreams?.length > 0 && (
                      <span>
                        <strong>Streams:</strong> {job.acceptedStreams.join(", ")}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state-card">
              <BriefcaseBusiness size={28} />
              <h3>No Published Opportunities Found</h3>
              <p>
                Verified job openings added by the Placement Cell will appear here.
                Meanwhile, register your career interests in the Company Directory.
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MY CAREER INTERESTS */}
      {activeTab === "interests" && (
        <div className="dash-panel">
          <div className="dash-panel-head">
            <div>
              <h2>My Career Interests ({interests.length})</h2>
              <p>
                Track your registered organizations, preferred roles, status updates,
                and notifications when matching roles open.
              </p>
            </div>
          </div>

          {interests.length > 0 ? (
            <div className="ch-interest-list">
              {interests.map((item) => (
                <div className="ch-interest-row" key={item._id}>
                  <div className="ch-interest-main">
                    <div className="ch-pill-row">
                      <span
                        className={`ch-badge ${getStatusBadgeClass(item.status)}`}
                      >
                        {item.status}
                      </span>
                      <span className="ch-industry-pill">
                        {item.company?.industry || "Organization"}
                      </span>
                    </div>
                    <h3>{item.company?.name || "Organization"}</h3>
                    <div className="ch-interest-meta">
                      <span>
                        <strong>Preferred Roles:</strong>{" "}
                        {(item.preferredRoles || []).join(", ")}
                      </span>
                      <span>
                        <strong>Type &amp; Location:</strong>{" "}
                        {item.preferredEmploymentType ||
                          item.opportunityType ||
                          "Internship or Full-time"}
                        {item.preferredLocation ? ` • ${item.preferredLocation}` : ""}
                      </span>
                      <span>
                        <Clock size={13} /> Submitted{" "}
                        {new Date(item.createdAt).toLocaleDateString()}
                      </span>
                      {item.latestUpdate && (
                        <span>
                          <BadgeCheck size={13} /> {item.latestUpdate}
                        </span>
                      )}
                      {item.adminRemarks && (
                        <span className="ch-admin-remark">
                          <strong>Placement Cell Remarks:</strong> {item.adminRemarks}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="ch-interest-actions">
                    {item.company && (
                      <button
                        type="button"
                        className="secondary-btn"
                        onClick={() =>
                          setSelectedSlug(item.company.slug || item.company._id)
                        }
                      >
                        View Profile
                      </button>
                    )}
                    {!["Withdrawn", "Closed"].includes(item.status) && (
                      <>
                        <button
                          type="button"
                          className="secondary-btn"
                          onClick={() => {
                            setEditingInterest(item);
                            setModalCompany(item.company);
                          }}
                        >
                          Update
                        </button>
                        <button
                          type="button"
                          className="secondary-btn ch-withdraw-btn"
                          onClick={() => handleWithdrawInterest(item._id)}
                        >
                          <Trash2 size={14} /> Withdraw
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state-card">
              <Sparkles size={28} />
              <h3>No Career Interests Registered Yet</h3>
              <p>
                Browse the Company Directory and select career paths that match your
                goals.
              </p>
              <button
                type="button"
                className="primary-btn"
                onClick={() => setActiveTab("companies")}
              >
                Explore Companies
              </button>
            </div>
          )}
        </div>
      )}

      {modalCompany && (
        <RegisterInterestModal
          company={modalCompany}
          user={user}
          existingInterest={editingInterest}
          onClose={() => {
            setModalCompany(null);
            setEditingInterest(null);
          }}
          onSuccess={(data) => {
            setModalCompany(null);
            setEditingInterest(null);
            setNotice(
              data.message ||
                "Your interest has been registered. You will be able to apply when a relevant opportunity becomes available."
            );
            loadCompaniesAndInterests();
          }}
        />
      )}
    </div>
  );
}

export default CareerOpportunitiesHub;
