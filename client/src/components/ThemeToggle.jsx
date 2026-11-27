import { Moon, Sun } from "lucide-react";

/**
 * Two-option Light / Dark theme switcher styled as a neumorphic segmented control.
 */
function ThemeToggle({ theme, onThemeChange }) {
  return (
    <div className="theme-switcher" role="group" aria-label="Color theme">
      <button
        type="button"
        className={`theme-option ${theme === "light" ? "active" : ""}`}
        onClick={() => onThemeChange("light")}
        aria-pressed={theme === "light"}
        title="Switch to Light Mode"
      >
        <Sun size={14} />
        <span>Light</span>
      </button>
      <button
        type="button"
        className={`theme-option ${theme === "dark" ? "active" : ""}`}
        onClick={() => onThemeChange("dark")}
        aria-pressed={theme === "dark"}
        title="Switch to Dark Mode"
      >
        <Moon size={14} />
        <span>Dark</span>
      </button>
    </div>
  );
}

export default ThemeToggle;
