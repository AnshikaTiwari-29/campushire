import { useId } from "react";

/**
 * Bespoke CampusHire architectural monogram badge + optional wordmark.
 */
function CampusHireLogo({
  size = 38,
  showWordmark = true,
  subtitle = "",
  variant = "default",
}) {
  const uid = useId().replace(/:/g, "");
  const bgId = `chLogoBg-${uid}`;
  const accentId = `chLogoAccent-${uid}`;
  const goldId = `chLogoGold-${uid}`;

  return (
    <span className={`ch-logo-lockup ${variant}`}>
      <span
        className="ch-logo-mark"
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id={bgId} x1="4" y1="3" x2="36" y2="38" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0F172A" />
              <stop offset="55%" stopColor="#132A3E" />
              <stop offset="100%" stopColor="#0D9488" />
            </linearGradient>
            <linearGradient id={accentId} x1="12" y1="10" x2="31" y2="29" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#5EEAD4" />
              <stop offset="100%" stopColor="#14B8A6" />
            </linearGradient>
            <linearGradient id={goldId} x1="25" y1="9" x2="31" y2="15" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </defs>
          <rect x="1.5" y="1.5" width="37" height="37" rx="10.5" fill={`url(#${bgId})`} />
          <rect
            x="2.25"
            y="2.25"
            width="35.5"
            height="35.5"
            rx="9.75"
            stroke="rgba(255,255,255,0.2)"
            strokeWidth="1.2"
          />
          {/* Architectural C crest */}
          <path
            d="M24.2 13.4C22.4 12 19.7 11.7 17.3 12.7C14 14.1 12.2 17.3 12.6 20.8C13 24.4 15.8 27.2 19.5 27.6C22 27.8 24.1 27 25.6 25.5"
            stroke="#F8FAFC"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          {/* Upward placement trajectory chevron / H crossbar */}
          <path
            d="M19.5 22.8L23.6 18.6L27.5 22.5"
            stroke={`url(#${accentId})`}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M23.6 18.6V27.2"
            stroke={`url(#${accentId})`}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Champagne gold north-star crest */}
          <circle cx="28.2" cy="12" r="2.2" fill={`url(#${goldId})`} />
        </svg>
      </span>

      {showWordmark && (
        <span className="ch-logo-text">
          <span className="ch-logo-wordmark">
            Campus<span>Hire</span>
          </span>
          {subtitle && <small className="ch-logo-sub">{subtitle}</small>}
        </span>
      )}
    </span>
  );
}

export default CampusHireLogo;
