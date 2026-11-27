import { getInitials } from "./careerConstants";

/**
 * Renders a crisp brand SVG/image logo for a company with clean inline vector SVG fallback.
 */
function CompanyLogoBadge({ company, sizeClass = "" }) {
  const brandColor = company?.brandColor || "#0d9488";
  const initials = getInitials(company?.name);

  if (company?.logoUrl) {
    return (
      <div
        className={`ch-company-logo has-svg ${sizeClass}`.trim()}
        style={{ background: "#ffffff" }}
      >
        <img src={company.logoUrl} alt={`${company.name} logo`} loading="lazy" />
      </div>
    );
  }

  // Fallback inline SVG emblem for newly added companies without a custom logoUrl
  return (
    <div
      className={`ch-company-logo has-svg ${sizeClass}`.trim()}
      style={{ background: "transparent" }}
    >
      <svg viewBox="0 0 64 64" role="img" aria-label={`${company?.name || "Company"} logo`}>
        <defs>
          <linearGradient id={`cb-${company?._id || initials}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={brandColor} />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="14" fill={`url(#cb-${company?._id || initials})`} />
        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="12"
          fill="none"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1.5"
        />
        <text
          x="32"
          y="39"
          textAnchor="middle"
          fontFamily="Manrope, Arial, sans-serif"
          fontWeight="800"
          fontSize="21"
          fill="#ffffff"
        >
          {initials}
        </text>
      </svg>
    </div>
  );
}

export default CompanyLogoBadge;
