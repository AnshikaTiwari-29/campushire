import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Send,
  X,
} from "lucide-react";
import { apiRequest } from "../../api/client";
import { DEGREE_OPTIONS } from "./careerConstants";

/**
 * Interactive multi-role Career Interest Registration modal with prefilled academic details,
 * confirmation summary step, and duplicate/validation handling.
 */
function RegisterInterestModal({
  company,
  user,
  initialRoles = [],
  existingInterest = null,
  onClose,
  onSuccess,
}) {
  const availableRoles = [
    ...(company?.careerAreas || []),
    ...(company?.entryLevelRoles || []),
  ].filter((val, idx, arr) => val && arr.indexOf(val) === idx);

  const [step, setStep] = useState(1); // 1 = Form, 2 = Confirmation Summary
  const [fullName, setFullName] = useState(
    existingInterest?.studentName || existingInterest?.fullName || user?.name || ""
  );
  const [email, setEmail] = useState(existingInterest?.email || user?.email || "");
  const [phone, setPhone] = useState(existingInterest?.phone || user?.phone || "");
  const [college, setCollege] = useState(
    existingInterest?.collegeName || existingInterest?.college || user?.college || ""
  );
  const [degree, setDegree] = useState(
    existingInterest?.degreeProgram ||
      existingInterest?.degree ||
      user?.degree ||
      user?.branch ||
      ""
  );
  const [academicStream, setAcademicStream] = useState(
    existingInterest?.academicStream || user?.academicStream || user?.branch || ""
  );
  const [graduationYear, setGraduationYear] = useState(
    existingInterest?.graduationYear ||
      user?.passingYear ||
      user?.graduationYear ||
      ""
  );
  const [cgpaOrPercentage, setCgpaOrPercentage] = useState(
    existingInterest?.cgpaOrPercentage || user?.cgpa || ""
  );
  const [preferredRoles, setPreferredRoles] = useState(
    existingInterest?.preferredRoles?.length
      ? existingInterest.preferredRoles
      : initialRoles.length
        ? initialRoles
        : availableRoles.slice(0, 1)
  );
  const [customRole, setCustomRole] = useState("");
  const [opportunityType, setOpportunityType] = useState(
    existingInterest?.preferredEmploymentType ||
      existingInterest?.opportunityType ||
      "Any"
  );
  const [preferredLocation, setPreferredLocation] = useState(
    existingInterest?.preferredLocation || ""
  );
  const [skillsText, setSkillsText] = useState(
    existingInterest?.skills?.length
      ? existingInterest.skills.join(", ")
      : Array.isArray(user?.skills)
        ? user.skills.join(", ")
        : ""
  );
  const [resumeUrl, setResumeUrl] = useState(
    existingInterest?.resumeUrl || user?.resumeUrl || ""
  );
  const [statement, setStatement] = useState(
    existingInterest?.interestStatement || existingInterest?.statement || ""
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const toggleRole = (role) => {
    setPreferredRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const addCustomRole = () => {
    const clean = customRole.trim();
    if (!clean) return;
    if (!preferredRoles.includes(clean)) {
      setPreferredRoles((prev) => [...prev, clean]);
    }
    setCustomRole("");
  };

  const handleReviewSummary = (e) => {
    e.preventDefault();
    setError("");
    if (!fullName.trim() || !email.trim()) {
      setError("Full name and email are required.");
      return;
    }
    if (preferredRoles.length === 0) {
      setError("Select at least one career area or preferred role.");
      return;
    }
    setStep(2);
  };

  const handleConfirmSubmit = async () => {
    setError("");
    setSubmitting(true);
    try {
      const payload = {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        college: college.trim(),
        degree: degree.trim(),
        branch: academicStream.trim() || degree.trim(),
        academicStream: academicStream.trim(),
        graduationYear: graduationYear.trim(),
        cgpaOrPercentage: cgpaOrPercentage.trim(),
        preferredRoles,
        opportunityType,
        preferredLocation: preferredLocation.trim(),
        skills: skillsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        resumeUrl: resumeUrl.trim(),
        statement: statement.trim(),
      };

      const isEdit = Boolean(existingInterest?._id);
      const endpoint = isEdit
        ? `/api/v1/company-interests/${existingInterest._id}`
        : `/api/v1/companies/${company.slug || company._id}/interest`;

      const data = await apiRequest(endpoint, {
        method: isEdit ? "PUT" : "POST",
        body: payload,
      });

      onSuccess?.(data);
    } catch (err) {
      setError(err.message || "Could not submit interest registration.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ch-modal-backdrop" role="dialog" aria-modal="true">
      <div className="ch-modal-card">
        <div className="ch-modal-head">
          <div>
            <span className="ch-modal-kicker">
              {existingInterest ? "Update Career Interest" : "Register Interest"}
            </span>
            <h2>{company?.name}</h2>
            <p>
              {company?.industry} •{" "}
              {step === 1
                ? "Select your preferred career areas and review your academic snapshot."
                : "Confirm your registration details before saving."}
            </p>
          </div>
          <button
            type="button"
            className="ch-icon-close"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {error && (
          <div className="auth-feedback error" role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {step === 1 ? (
          <form className="ch-modal-form" onSubmit={handleReviewSummary}>
            <div className="workspace-form-grid">
              <label className="auth-field">
                <span>Full Name</span>
                <div className="auth-input-wrap">
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
              </label>

              <label className="auth-field">
                <span>Email Address</span>
                <div className="auth-input-wrap">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </label>

              <label className="auth-field">
                <span>Contact Number</span>
                <div className="auth-input-wrap">
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98XXXXXXXX"
                  />
                </div>
              </label>

              <label className="auth-field">
                <span>College / University</span>
                <div className="auth-input-wrap">
                  <input
                    value={college}
                    onChange={(e) => setCollege(e.target.value)}
                    placeholder="Institution name"
                  />
                </div>
              </label>

              <label className="auth-field">
                <span>Degree / Qualification</span>
                <div className="auth-input-wrap">
                  <select
                    value={degree}
                    onChange={(e) => setDegree(e.target.value)}
                  >
                    <option value="">Select Degree</option>
                    {DEGREE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </label>

              <label className="auth-field">
                <span>Academic Stream / Branch</span>
                <div className="auth-input-wrap">
                  <input
                    value={academicStream}
                    onChange={(e) => setAcademicStream(e.target.value)}
                    placeholder="e.g. Finance, Marketing, CSE, Pharmacy"
                  />
                </div>
              </label>

              <label className="auth-field">
                <span>Graduation Year</span>
                <div className="auth-input-wrap">
                  <input
                    value={graduationYear}
                    onChange={(e) => setGraduationYear(e.target.value)}
                    placeholder="e.g. 2027"
                  />
                </div>
              </label>

              <label className="auth-field">
                <span>CGPA / Percentage</span>
                <div className="auth-input-wrap">
                  <input
                    value={cgpaOrPercentage}
                    onChange={(e) => setCgpaOrPercentage(e.target.value)}
                    placeholder="e.g. 8.4 CGPA or 82%"
                  />
                </div>
              </label>

              <label className="auth-field">
                <span>Preferred Opportunity Type</span>
                <div className="auth-input-wrap">
                  <select
                    value={opportunityType}
                    onChange={(e) => setOpportunityType(e.target.value)}
                  >
                    <option value="Any">Internship or Full-time</option>
                    <option value="Full-time">Full-time</option>
                    <option value="Internship">Internship</option>
                    <option value="Part-time">Part-time</option>
                  </select>
                </div>
              </label>

              <label className="auth-field">
                <span>Preferred Location</span>
                <div className="auth-input-wrap">
                  <input
                    value={preferredLocation}
                    onChange={(e) => setPreferredLocation(e.target.value)}
                    placeholder="e.g. Bengaluru, Mumbai, Hybrid"
                  />
                </div>
              </label>

              <div className="auth-field workspace-span-2">
                <span>Preferred Career Areas / Roles (Multi-select)</span>
                <div className="ch-role-selector">
                  {availableRoles.map((role) => {
                    const active = preferredRoles.includes(role);
                    return (
                      <button
                        key={role}
                        type="button"
                        className={`ch-role-chip ${active ? "active" : ""}`}
                        onClick={() => toggleRole(role)}
                      >
                        {active && <CheckCircle2 size={14} />}
                        <span>{role}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="ch-custom-role-row">
                  <input
                    value={customRole}
                    onChange={(e) => setCustomRole(e.target.value)}
                    placeholder="Add another preferred role (optional)"
                  />
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={addCustomRole}
                  >
                    Add
                  </button>
                </div>
              </div>

              <label className="auth-field workspace-span-2">
                <span>Skills (comma separated)</span>
                <div className="auth-input-wrap">
                  <input
                    value={skillsText}
                    onChange={(e) => setSkillsText(e.target.value)}
                    placeholder="Communication, Excel, Java, Analytics, Operations"
                  />
                </div>
              </label>

              <label className="auth-field workspace-span-2">
                <span>Resume / Portfolio Link (optional)</span>
                <div className="auth-input-wrap">
                  <input
                    value={resumeUrl}
                    onChange={(e) => setResumeUrl(e.target.value)}
                    placeholder="https://..."
                  />
                </div>
              </label>

              <label className="auth-field workspace-span-2">
                <span>Brief Statement of Interest (optional)</span>
                <textarea
                  className="workspace-textarea"
                  rows={3}
                  value={statement}
                  onChange={(e) => setStatement(e.target.value)}
                  placeholder="Share why this organization and career path align with your goals..."
                />
              </label>
            </div>

            <div className="ch-modal-actions">
              <button type="button" className="secondary-btn" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="primary-btn">
                <ClipboardCheck size={16} />
                Review Summary
              </button>
            </div>
          </form>
        ) : (
          <div className="ch-confirm-summary">
            <div className="ch-summary-box">
              <h4>Registration Confirmation Summary</h4>
              <div className="ch-summary-grid">
                <div>
                  <small>Organization</small>
                  <strong>{company?.name}</strong>
                </div>
                <div>
                  <small>Applicant</small>
                  <strong>{fullName}</strong>
                </div>
                <div>
                  <small>Academic Background</small>
                  <strong>
                    {[degree, academicStream].filter(Boolean).join(" • ") || "Not specified"}
                  </strong>
                </div>
                <div>
                  <small>Graduation &amp; Score</small>
                  <strong>
                    {[graduationYear, cgpaOrPercentage].filter(Boolean).join(" • ") || "N/A"}
                  </strong>
                </div>
                <div>
                  <small>Opportunity Preference</small>
                  <strong>
                    {opportunityType}
                    {preferredLocation ? ` • ${preferredLocation}` : ""}
                  </strong>
                </div>
                <div>
                  <small>Selected Career Areas</small>
                  <strong>{preferredRoles.join(", ")}</strong>
                </div>
              </div>
              <p className="ch-summary-note">
                Your profile details and selected career interests will be stored so
                the placement cell can notify you whenever matching verified roles open.
              </p>
            </div>

            <div className="ch-modal-actions">
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setStep(1)}
                disabled={submitting}
              >
                Edit Details
              </button>
              <button
                type="button"
                className="primary-btn"
                onClick={handleConfirmSubmit}
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Send size={16} />
                    {existingInterest ? "Update Interest" : "Confirm & Register Interest"}
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default RegisterInterestModal;
