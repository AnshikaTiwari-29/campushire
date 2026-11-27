import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
} from "lucide-react";
import CampusHireLogo from "./CampusHireLogo";

const API_BASE = import.meta.env.VITE_API_URL || "";

/**
 * Authentication page supporting both user login and new student registration.
 */
function AuthPage({ mode = "login", onModeChange, onSuccess, onBack }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (nextMode) => {
    setError("");
    setPassword("");
    setConfirmPassword("");
    onModeChange(nextMode);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();

    if (mode === "signup") {
      if (!trimmedName) {
        setError("Please enter your full name.");
        return;
      }
      if (password.length < 8) {
        setError("Password must be at least 8 characters long.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    if (!trimmedEmail || !password) {
      setError("Please enter your email ID and password.");
      return;
    }

    setSubmitting(true);

    try {
      const endpoint =
        mode === "signup"
          ? `${API_BASE}/api/auth/register`
          : `${API_BASE}/api/auth/login`;
      const payload =
        mode === "signup"
          ? { name: trimmedName, email: trimmedEmail, password }
          : { email: trimmedEmail, password };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(data.message || "Authentication failed. Please try again.");
        return;
      }

      onSuccess(data.user, data.token);
    } catch {
      setError("Unable to reach the server. Make sure the backend is running.");
    } finally {
      setSubmitting(false);
    }
  };

  const isSignup = mode === "signup";

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <div className="auth-info">
          <button type="button" className="auth-back" onClick={onBack}>
            <ArrowLeft size={16} />
            Back to CampusHire
          </button>

          <div className="auth-brand">
            <CampusHireLogo size={40} />
          </div>

          <span className="eyebrow">STUDENT PORTAL</span>

          <h1>
            {isSignup
              ? "Create your student account."
              : "Welcome back to your placement hub."}
          </h1>

          <p>
            {isSignup
              ? "Register with your email ID and password to explore internships, check eligibility, and track applications."
              : "Sign in with your registered email ID and password to continue your campus placement journey."}
          </p>

          <ul className="auth-highlights">
            <li>
              <CheckCircle2 size={17} />
              Discover verified campus opportunities
            </li>
            <li>
              <CheckCircle2 size={17} />
              Check role eligibility in one place
            </li>
            <li>
              <CheckCircle2 size={17} />
              Track application progress anytime
            </li>
          </ul>
        </div>

        <div className="auth-card">
          <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={!isSignup}
              className={`auth-tab ${!isSignup ? "active" : ""}`}
              onClick={() => switchMode("login")}
            >
              Log in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isSignup}
              className={`auth-tab ${isSignup ? "active" : ""}`}
              onClick={() => switchMode("signup")}
            >
              Sign up
            </button>
          </div>

          <div className="auth-card-header">
            <h2>{isSignup ? "Create account" : "Log in to CampusHire"}</h2>
            <p>
              {isSignup
                ? "Fill in your details below to register."
                : "Enter your email ID and password to continue."}
            </p>
          </div>

          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit}>
            {isSignup && (
              <label className="auth-field">
                <span>Full Name</span>
                <div className="auth-input-wrap">
                  <User size={17} />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    autoComplete="name"
                    required
                  />
                </div>
              </label>
            )}

            <label className="auth-field">
              <span>Email ID</span>
              <div className="auth-input-wrap">
                <Mail size={17} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@college.edu"
                  autoComplete="email"
                  required
                />
              </div>
            </label>

            <label className="auth-field">
              <span>Password</span>
              <div className="auth-input-wrap">
                <Lock size={17} />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isSignup ? "Minimum 8 characters" : "Enter your password"}
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  minLength={isSignup ? 8 : undefined}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>

            {isSignup && (
              <label className="auth-field">
                <span>Confirm Password</span>
                <div className="auth-input-wrap">
                  <Lock size={17} />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                </div>
              </label>
            )}

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={submitting}
            >
              {submitting
                ? isSignup
                  ? "Creating account..."
                  : "Logging in..."
                : isSignup
                  ? "Create Account"
                  : "Log in"}
              <ArrowRight size={17} />
            </button>
          </form>

          <p className="auth-switch-note">
            {isSignup ? "Already have an account?" : "New to CampusHire?"}{" "}
            <button
              type="button"
              className="auth-switch-link"
              onClick={() => switchMode(isSignup ? "login" : "signup")}
            >
              {isSignup ? "Log in" : "Sign up"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

export default AuthPage;
