/**
 * Format a User document into a safe public object without exposing password hashes.
 */
const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  rollNumber: user.rollNumber || "",
  branch: user.branch || user.degree || "",
  academicStream: user.academicStream || "",
  specialization: user.specialization || "",
  semester: user.semester || "",
  passingYear: user.passingYear || user.graduationYear || "",
  lastLoginAt: user.lastLoginAt,
  profilePhoto: user.profilePhoto || "",
  headline: user.headline || "",
  college: user.college || "",
  degree: user.degree || user.branch || "",
  graduationYear: user.graduationYear || user.passingYear || "",
  cgpa: user.cgpa || "",
  phone: user.phone || "",
  skills: Array.isArray(user.skills) ? user.skills : [],
  bio: user.bio || "",
  resumeUrl: user.resumeUrl || "",
  resumeFileName: user.resumeFileName || "",
  instagramUrl: user.instagramUrl || "",
  linkedinUrl: user.linkedinUrl || "",
  githubUrl: user.githubUrl || "",
  isActive: user.isActive !== false,
  preferences: {
    emailAlerts: user.preferences?.emailAlerts !== false,
    applicationUpdates: user.preferences?.applicationUpdates !== false,
    showProfileToRecruiters:
      user.preferences?.showProfileToRecruiters !== false,
  },
  createdAt: user.createdAt,
});

const matchesTokenList = (studentText, allowedList) => {
  const normalized = studentText.toLowerCase().replace(/\./g, "");
  return allowedList.some((entry) => {
    const tokens = String(entry)
      .split(/[/,|]+/)
      .map((t) => t.trim().toLowerCase().replace(/\./g, ""))
      .filter(Boolean);
    return tokens.some(
      (tok) => normalized.includes(tok) || tok.includes(normalized)
    );
  });
};

/**
 * Role-level multidisciplinary eligibility evaluation.
 * Returns one of:
 * - "Eligible"
 * - "Not Eligible"
 * - "Eligibility Review Required"
 * - "Open to All Qualified Applicants"
 */
const evaluateRoleEligibility = (student, job = {}) => {
  const acceptedDegrees = Array.isArray(job.acceptedDegrees)
    ? job.acceptedDegrees.filter(Boolean)
    : [];
  const acceptedStreams = Array.isArray(job.acceptedStreams) && job.acceptedStreams.length > 0
    ? job.acceptedStreams.filter(Boolean)
    : Array.isArray(job.eligibleBranches)
      ? job.eligibleBranches.filter(Boolean)
      : [];
  const specializations = Array.isArray(job.specializations)
    ? job.specializations.filter(Boolean)
    : [];
  const passingYears = Array.isArray(job.passingYears)
    ? job.passingYears.filter(Boolean)
    : [];
  const minCgpa = Number(job.minCgpa) || 0;
  const additionalCriteria = String(job.additionalCriteria || "").trim();

  const hasCriteria =
    acceptedDegrees.length > 0 ||
    acceptedStreams.length > 0 ||
    specializations.length > 0 ||
    passingYears.length > 0 ||
    minCgpa > 0 ||
    Boolean(additionalCriteria);

  if (!hasCriteria) {
    return {
      isEligible: true,
      eligibilityStatus: "Open to All Qualified Applicants",
      eligibilityReason:
        "No specific academic stream restriction is configured, subject to role skills and qualifications.",
    };
  }

  const unmetReasons = [];
  const missingInfoReasons = [];

  if (minCgpa > 0) {
    const studentCgpa = Number.parseFloat(student.cgpa);
    if (Number.isNaN(studentCgpa)) {
      missingInfoReasons.push(
        `Requires ${minCgpa}+ CGPA (add your CGPA in My Profile)`
      );
    } else if (studentCgpa < minCgpa) {
      unmetReasons.push(`Minimum ${minCgpa} CGPA required`);
    }
  }

  if (acceptedDegrees.length > 0) {
    const studentDegree = (student.degree || student.branch || "").trim();
    if (!studentDegree) {
      missingInfoReasons.push(
        `Degree required (${acceptedDegrees.join(", ")}) — add in My Profile`
      );
    } else if (!matchesTokenList(studentDegree, acceptedDegrees)) {
      unmetReasons.push(`Accepted degrees: ${acceptedDegrees.join(", ")}`);
    }
  }

  if (acceptedStreams.length > 0) {
    const studentStream = [
      student.academicStream,
      student.branch,
      student.degree,
      student.specialization,
    ]
      .filter(Boolean)
      .join(" ")
      .trim();
    if (!studentStream) {
      missingInfoReasons.push(
        `Stream required (${acceptedStreams.join(", ")}) — add in My Profile`
      );
    } else if (!matchesTokenList(studentStream, acceptedStreams)) {
      unmetReasons.push(`Accepted streams: ${acceptedStreams.join(", ")}`);
    }
  }

  if (specializations.length > 0) {
    const studentSpec = [student.specialization, student.branch]
      .filter(Boolean)
      .join(" ")
      .trim();
    if (!studentSpec) {
      missingInfoReasons.push(
        `Specialization required (${specializations.join(", ")})`
      );
    } else if (!matchesTokenList(studentSpec, specializations)) {
      unmetReasons.push(`Specializations: ${specializations.join(", ")}`);
    }
  }

  if (passingYears.length > 0) {
    const studentYear = String(
      student.passingYear || student.graduationYear || ""
    ).trim();
    if (!studentYear) {
      missingInfoReasons.push(
        `Graduation year required (${passingYears.join(", ")})`
      );
    } else if (!passingYears.includes(studentYear)) {
      unmetReasons.push(`Eligible batch: ${passingYears.join(", ")}`);
    }
  }

  if (unmetReasons.length > 0) {
    return {
      isEligible: false,
      eligibilityStatus: "Not Eligible",
      eligibilityReason: unmetReasons.join(" • "),
    };
  }

  if (missingInfoReasons.length > 0 || additionalCriteria) {
    const notes = [...missingInfoReasons];
    if (additionalCriteria) notes.push(`Role criteria: ${additionalCriteria}`);
    return {
      isEligible: false,
      eligibilityStatus: "Eligibility Review Required",
      eligibilityReason: notes.join(" • "),
    };
  }

  return {
    isEligible: true,
    eligibilityStatus: "Eligible",
    eligibilityReason: "You match all mandatory role criteria.",
  };
};

// Backwards-compatible alias
const evaluateEligibility = evaluateRoleEligibility;

module.exports = { formatUser, evaluateRoleEligibility, evaluateEligibility };
