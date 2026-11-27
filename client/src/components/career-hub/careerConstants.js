export const INDUSTRIES = [
  "IT & Technology",
  "Consulting",
  "Banking & Finance",
  "E-commerce",
  "FMCG",
  "Manufacturing",
  "Retail",
  "Healthcare",
  "Pharmaceutical",
  "Aviation",
  "Hospitality",
  "Telecommunications",
  "Education",
  "Media & Entertainment",
  "Logistics",
  "Agriculture",
  "Other Industries",
];

export const DEGREE_OPTIONS = [
  "B.Tech / B.E.",
  "BCA / MCA",
  "BBA / MBA",
  "B.Com / M.Com",
  "BA / MA",
  "B.Sc / M.Sc",
  "B.Pharm / M.Pharm",
  "B.Des / Design",
  "BHM / Hotel Management",
  "B.Ed / Education",
  "Diploma",
  "Other",
];

export const INTEREST_STATUSES = [
  "Interest Registered",
  "Under Review",
  "Opportunity Available",
  "Application Open",
  "Application Submitted",
  "Closed",
  "Withdrawn",
];

export const getStatusBadgeClass = (status) => {
  switch (status) {
    case "Eligible":
    case "Application Open":
    case "Application Submitted":
      return "ch-badge-success";
    case "Opportunity Available":
    case "Open to All Qualified Applicants":
      return "ch-badge-teal";
    case "Eligibility Review Required":
    case "Under Review":
    case "Interest Registered":
      return "ch-badge-amber";
    case "Not Eligible":
    case "Closed":
    case "Withdrawn":
      return "ch-badge-muted";
    default:
      return "ch-badge-neutral";
  }
};

export const getInitials = (name) =>
  String(name || "C")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");
