import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { apiRequest } from "../api/client";
import CampusHireLogo from "./CampusHireLogo";

/**
 * Dedicated Placement Cell Admin Login Portal (no public admin registration).
 */
function AdminAuthPage({ onNavigate, onAuthSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotBox, setShowForgotBox] = useState(false);
  const [forgotStatus, setForgotStatus] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleForgotSubmit = async () => {
    setError("");
    setForgotStatus("");
    try {
      const data = await apiRequest("/api/auth/forgot-password", {
        method: "POST",
        body: { email },
      });
      setForgotStatus(data.message);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setForgotStatus("");

    if (!email.trim() || !password) {
      setError("Please enter your administrator email and password.");
      return;
    }

    setSubmitting(true);

    try {
      const data = await apiRequest("/api/auth/admin/login", {
        method: "POST",
        body: {
          email: email.trim(),
          password,
        },
      });
      onAuthSuccess(data.user, "/admin/dashboard");
    } catch (err) {
      setError(err.message || "Admin authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page admin-auth-theme">
      <div className="auth-shell">
        <div className="auth-info admin-auth-info">
          <button
            type="button"
            className="auth-back"
            onClick={() => onNavigate("/")}
          >
            <ArrowLeft size={16} />
            Back to CampusHire
          </button>

          <div className="auth-brand">
            <CampusHireLogo size={40} subtitle="Admin Portal" />
          </div>

          <span className="eyebrow admin-eyebrow">PLACEMENT CELL PORTAL</span>

          <h1>Authorized Administrator Access</h1>

          <p>
            Manage registered students, partner companies, active placement drives,
            application pipelines, and campus analytics.
          </p>

          <ul className="auth-highlights">
            <li>
              <CheckCircle2 size={17} />
              Role-verified via backend JWT &amp; HTTP-only cookies
            </li>
            <li>
              <CheckCircle2 size={17} />
              No public admin registration permitted
            </li>
            <li>
              <CheckCircle2 size={17} />
              Student accounts are blocked from admin routes
            </li>
          </ul>

          <div className="auth-portal-switch-box admin-switch-box">
            <GraduationCap size={16} />
            <span>Looking for the Student Portal?</span>
            <button type="button" onClick={() => onNavigate("/student/login")}>
              Go to Student Login
            </button>
          </div>
        </div>

        <div className="auth-card">
          <div className="admin-lock-badge">
            <ShieldCheck size={16} />
            RESTRICTED ADMIN PORTAL
          </div>

          <div className="auth-card-header">
            <h2>Admin Sign In</h2>
            <p>
              Sign in with an administrator account provisioned by the Placement Cell.
            </p>
          </div>

          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          {forgotStatus && (
            <div className="workspace-success" role="status">
              <CheckCircle2 size={16} />
              {forgotStatus}
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit}>
            <label className="auth-field">
              <span>Admin Email</span>
              <div className="auth-input-wrap">
                <Mail size={16} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@university.edu"
                  autoComplete="email"
                  required
                />
              </div>
            </label>

            <label className="auth-field">
              <span>Password</span>
              <div className="auth-input-wrap">
                <Lock size={16} />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            <div className="auth-login-helpers">
              <span className="admin-policy-note">HTTP-only secure cookie session</span>
              <button
                type="button"
                className="auth-switch-link"
                onClick={() => setShowForgotBox((prev) => !prev)}
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              className="auth-submit-btn admin-submit-btn"
              disabled={submitting}
            >
              {submitting ? "Verifying admin access..." : "Sign in to Admin Dashboard"}
              <ArrowRight size={17} />
            </button>
          </form>

          {showForgotBox && (
            <div className="forgot-box">
              <p>
                Admin credentials are managed through server CLI provisioning.
                Click below for help.
              </p>
              <button
                type="button"
                className="secondary-btn"
                onClick={handleForgotSubmit}
              >
                View Recovery Guidance
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminAuthPage;
