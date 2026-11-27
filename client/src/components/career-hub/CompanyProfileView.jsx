import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  CalendarClock,
  CheckCircle2,
  Compass,
  ExternalLink,
  GraduationCap,
  Loader2,
  MapPin,
  Sparkles,
} from "lucide-react";
import { apiRequest } from "../../api/client";
import { getInitials, getStatusBadgeClass } from "./careerConstants";
import RegisterInterestModal from "./RegisterInterestModal";

/**
 * Full Company Profile Page showing multidisciplinary career areas, verified info,
 * role-level eligibility on published opportunities, and career interest registration.
 */
function CompanyProfileView({
  companySlugOrId,
  user,
  onBack,
  onInterestChanged,
  onApplied,
}) {
  const [company, setCompany] = useState(null);
  const [opportunities, setOpportunities] = useState([]);
  const [myInterest, setMyInterest] = useState(null);
  const [selectedCareerPaths, setSelectedCareerPaths] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [applyingId, setApplyingId] = useState("");

  const applyProfileData = useCallback((data) => {
    setCompany(data.company);
    setOpportunities(data.opportunities || []);
    setMyInterest(data.myInterest || null);
    if (data.myInterest?.preferredRoles?.length) {
      setSelectedCareerPaths(data.myInterest.preferredRoles);
    }
  }, []);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest(`/api/v1/companies/${companySlugOrId}`);
      applyProfileData(data);
    } catch (err) {
      setError(err.message || "Failed to load company profile.");
    } finally {
      setLoading(false);
    }
  }, [companySlugOrId, applyProfileData]);

  useEffect(() => {
    let active = true;
    apiRequest(`/api/v1/companies/${companySlugOrId}`)
      .then((data) => {
        if (active) applyProfileData(data);
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load company profile.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [companySlugOrId, applyProfileData]);

  const toggleCareerPath = (pathName) => {
    setSelectedCareerPaths((prev) =>
      prev.includes(pathName)
        ? prev.filter((item) => item !== pathName)
        : [...prev, pathName]
    );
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
      setNotice(data.message || "Application submitted!");
      await loadProfile();
      onApplied?.();
    } catch (err) {
      setError(err.message || "Could not submit application.");
    } finally {
      setApplyingId("");
    }
  };

  if (loading) {
    return (
      <div className="dash-panel ch-loading-box">
        <Loader2 size={24} className="spin" />
        <span>Loading organization profile...</span>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="dash-panel">
        <button type="button" className="secondary-btn" onClick={onBack}>
          <ArrowLeft size={16} /> Back to Explore Companies
        </button>
        <p className="dash-muted-line">{error || "Company not found."}</p>
      </div>
    );
  }

  return (
    <div className="ch-profile-shell">
      <div className="ch-profile-topbar">
        <button type="button" className="secondary-btn" onClick={onBack}>
          <ArrowLeft size={16} /> Back to Directory
        </button>
        <div className="ch-profile-top-actions">
          {(company.careersUrl || company.website) && (
            <a
              href={company.careersUrl || company.website}
              target="_blank"
              rel="noreferrer"
              className="secondary-btn ch-link-btn"
            >
              Official Careers Website <ExternalLink size={14} />
            </a>
          )}
          <button
            type="button"
            className="primary-btn"
            onClick={() => setShowModal(true)}
          >
            <Sparkles size={16} />
            {myInterest ? "Update Registered Interest" : "Register Interest"}
          </button>
        </div>
      </div>

      {error && <div className="dash-alert error">{error}</div>}
      {notice && <div className="dash-alert success">{notice}</div>}

      <div className="dash-panel ch-hero-company-card">
        <div className="ch-hero-company-head">
          <div
            className="ch-company-logo lg"
            style={{ background: company.brandColor || "#0d9488" }}
          >
            {company.logoUrl ? (
              <img src={company.logoUrl} alt={`${company.name} logo`} />
            ) : (
              <span>{getInitials(company.name)}</span>
            )}
          </div>
          <div className="ch-hero-company-meta">
            <div className="ch-pill-row">
              <span className="ch-industry-pill">{company.industry}</span>
              {company.featured && (
                <span className="ch-badge ch-badge-teal">Featured Employer</span>
              )}
              {myInterest && (
                <span className={`ch-badge ${getStatusBadgeClass(myInterest.status)}`}>
                  {myInterest.status}
                </span>
              )}
            </div>
            <h1>{company.name}</h1>
            <p>{company.description}</p>
            <div className="ch-meta-line">
              {company.headquarters && (
                <span>
                  <Building2 size={14} /> HQ: {company.headquarters}
                </span>
              )}
              {company.location && (
                <span>
                  <MapPin size={14} /> Hubs: {company.location}
                </span>
              )}
              {company.lastVerifiedAt && (
                <span>
                  <BadgeCheck size={14} /> Verified{" "}
                  {new Date(company.lastVerifiedAt).toLocaleDateString()}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Career Path Exploration */}
      <div className="dash-panel">
        <div className="dash-panel-head">
          <div>
            <h2>Which Career Path Interests You?</h2>
            <p>
              Select one or more career areas at {company.name} to include in your
              interest registration.
            </p>
          </div>
          <button
            type="button"
            className="primary-btn"
            onClick={() => setShowModal(true)}
          >
            Continue with{" "}
            {selectedCareerPaths.length > 0
              ? `${selectedCareerPaths.length} Selected`
              : "Interest Form"}
          </button>
        </div>

        <div className="ch-career-path-grid">
          {(company.careerAreas || []).map((area) => {
            const active = selectedCareerPaths.includes(area);
            return (
              <button
                key={area}
                type="button"
                className={`ch-career-path-card ${active ? "selected" : ""}`}
                onClick={() => toggleCareerPath(area)}
              >
                <div className="ch-path-icon">
                  <Compass size={18} />
                </div>
                <div>
                  <strong>{area}</strong>
                  <span>{active ? "Selected for registration" : "Click to select"}</span>
                </div>
                {active && <CheckCircle2 size={18} className="ch-path-check" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Multidisciplinary Details Grid */}
      <div className="ch-two-col-grid">
        <div className="dash-panel">
          <h3>
            <GraduationCap size={17} /> Relevant Academic Backgrounds
          </h3>
          <div className="ch-tag-list">
            {(company.relevantBackgrounds || []).map((bg) => (
              <span key={bg} className="ch-tag-chip">
                {bg}
              </span>
            ))}
          </div>

          <h3 className="ch-subhead">
            <BriefcaseBusiness size={17} /> Common Entry-Level Role Categories
          </h3>
          <div className="ch-tag-list">
            {(company.entryLevelRoles || []).map((role) => (
              <span key={role} className="ch-tag-chip subtle">
                {role}
              </span>
            ))}
          </div>
        </div>

        <div className="dash-panel">
          <h3>
            <Sparkles size={17} /> Recommended Skills
          </h3>
          <div className="ch-tag-list">
            {(company.recommendedSkills || []).map((skill) => (
              <span key={skill} className="ch-tag-chip">
                {skill}
              </span>
            ))}
          </div>

          <h3 className="ch-subhead">
            <CalendarClock size={17} /> Internship &amp; Official Portal Guidance
          </h3>
          <p className="ch-info-para">
            {company.internshipInfo ||
              "Refer to the official careers portal or CampusHire verified opportunities below for active internships."}
          </p>
        </div>
      </div>

      {/* Verified Published Opportunities with Role-Level Eligibility */}
      <div className="dash-panel">
        <div className="dash-panel-head">
          <div>
            <h2>Verified Opportunities at {company.name} ({opportunities.length})</h2>
            <p>
              Eligibility is evaluated individually per published role against your
              academic profile ({user?.degree || user?.branch || "Update your profile"}
              ).
            </p>
          </div>
        </div>

        {opportunities.length > 0 ? (
          <div className="ch-opp-list">
            {opportunities.map((job) => (
              <div className="ch-opp-card" key={job._id}>
                <div className="ch-opp-top">
                  <div>
                    <div className="ch-pill-row">
                      <span className="ch-industry-pill">{job.type}</span>
                      {job.department && (
                        <span className="ch-badge ch-badge-neutral">
                          {job.department}
                        </span>
                      )}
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
                        ? ` • Deadline: ${new Date(job.deadline).toLocaleDateString()}`
                        : ""}
                    </span>
                  </div>

                  <div className="ch-opp-actions">
                    {job.officialApplyUrl && (
                      <a
                        href={job.officialApplyUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="secondary-btn ch-link-btn"
                      >
                        Official Link <ExternalLink size={13} />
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
                          ? "Applying..."
                          : job.eligibilityStatus === "Not Eligible"
                            ? "Not Eligible"
                            : "Apply via CampusHire"}
                    </button>
                  </div>
                </div>

                {job.description && <p className="ch-opp-desc">{job.description}</p>}

                <div className="ch-opp-criteria">
                  <span>
                    <strong>Eligibility Reason:</strong> {job.eligibilityReason}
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
            <BriefcaseBusiness size={26} />
            <h3>No Verified CampusHire Openings Listed Right Now</h3>
            <p>
              Register your interest above to be notified as soon as {company.name}{" "}
              or the Placement Cell publishes verified roles matching your profile.
            </p>
            <button
              type="button"
              className="primary-btn"
              onClick={() => setShowModal(true)}
            >
              Register Interest for Future Opportunities
            </button>
          </div>
        )}
      </div>

      {showModal && (
        <RegisterInterestModal
          company={company}
          user={user}
          initialRoles={selectedCareerPaths}
          existingInterest={myInterest}
          onClose={() => setShowModal(false)}
          onSuccess={(data) => {
            setShowModal(false);
            setNotice(
              data.message ||
                "Your interest has been registered. You will be able to apply when a relevant opportunity becomes available."
            );
            loadProfile();
            onInterestChanged?.();
          }}
        />
      )}
    </div>
  );
}

export default CompanyProfileView;
