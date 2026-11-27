import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  Hash,
  Lock,
  Mail,
  ShieldAlert,
  User,
} from "lucide-react";
import { apiRequest } from "../api/client";
import CampusHireLogo from "./CampusHireLogo";

/**
 * Separate Student Authentication Portal supporting Login and Student Registration.
 */
function StudentAuthPage({ mode = "login", onNavigate, onAuthSuccess }) {
  const isRegister = mode === "register";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [branch, setBranch] = useState("");
  const [semester, setSemester] = useState("");
  const [passingYear, setPassingYear] = useState("");
  const [rememberMe, setRememberMe] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showForgotBox, setShowForgotBox] = useState(false);
  const [forgotStatus, setForgotStatus] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const switchPortalMode = (nextMode) => {
    setError("");
    setForgotStatus("");
    setShowForgotBox(false);
    setPassword("");
    setConfirmPassword("");
    onNavigate(nextMode === "register" ? "/student/register" : "/student/login");
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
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

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("Please enter your university email and password.");
      return;
    }

    if (isRegister) {
      if (
        !name.trim() ||
        !rollNumber.trim() ||
        !branch.trim() ||
        !semester.trim() ||
        !passingYear.trim()
      ) {
        setError("Please fill in all required student registration fields.");
        return;
      }
      if (password.length < 8) {
        setError("Password must be at least 8 characters long.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Password and Confirm Password do not match.");
        return;
      }
    }

    setSubmitting(true);

    try {
      const path = isRegister
        ? "/api/auth/student/register"
        : "/api/auth/student/login";
      const body = isRegister
        ? {
            name: name.trim(),
            email: trimmedEmail,
            password,
            confirmPassword,
            rollNumber: rollNumber.trim(),
            branch: branch.trim(),
            semester: semester.trim(),
            passingYear: passingYear.trim(),
          }
        : {
            email: trimmedEmail,
            password,
            rememberMe,
          };

      const data = await apiRequest(path, { method: "POST", body });
      onAuthSuccess(data.user, "/student/dashboard");
    } catch (err) {
      setError(err.message || "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page student-auth-theme">
      <div className="auth-shell">
        <div className="auth-info">
          <button
            type="button"
            className="auth-back"
            onClick={() => onNavigate("/")}
          >
            <ArrowLeft size={16} />
            Back to CampusHire
          </button>

          <div className="auth-brand">
            <CampusHireLogo size={40} />
          </div>

          <span className="eyebrow">STUDENT PORTAL</span>

          <h1>
            {isRegister
              ? "Register for Campus Placements."
              : "Welcome back, Student."}
          </h1>

          <p>
            {isRegister
              ? "Create your verified student account with your university roll number and academic details."
              : "Sign in with your university email and password to view eligible drives and track applications."}
          </p>

          <ul className="auth-highlights">
            <li>
              <CheckCircle2 size={17} />
              Check eligibility across active campus drives
            </li>
            <li>
              <CheckCircle2 size={17} />
              Manage your profile, photo, and resume
            </li>
            <li>
              <CheckCircle2 size={17} />
              Track application shortlists and selections
            </li>
          </ul>

          <div className="auth-portal-switch-box">
            <ShieldAlert size={16} />
            <span>Are you a Placement Cell Administrator?</span>
            <button type="button" onClick={() => onNavigate("/admin/login")}>
              Go to Admin Login
            </button>
          </div>
        </div>

        <div className="auth-card">
          <div className="auth-tabs" role="tablist" aria-label="Student authentication">
            <button
              type="button"
              role="tab"
              aria-selected={!isRegister}
              className={`auth-tab ${!isRegister ? "active" : ""}`}
              onClick={() => switchPortalMode("login")}
            >
              Student Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isRegister}
              className={`auth-tab ${isRegister ? "active" : ""}`}
              onClick={() => switchPortalMode("register")}
            >
              Register
            </button>
          </div>

          <div className="auth-card-header">
            <h2>{isRegister ? "Student Registration" : "Student Login"}</h2>
            <p>
              {isRegister
                ? "All accounts are created with the student role automatically."
                : "Enter your university email and password to continue."}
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
            {isRegister && (
              <div className="auth-two-col">
                <label className="auth-field">
                  <span>Full Name</span>
                  <div className="auth-input-wrap">
                    <User size={16} />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Anshika Tiwari"
                      required
                    />
                  </div>
                </label>

                <label className="auth-field">
                  <span>University Roll Number</span>
                  <div className="auth-input-wrap">
                    <Hash size={16} />
                    <input
                      type="text"
                      value={rollNumber}
                      onChange={(e) => setRollNumber(e.target.value)}
                      placeholder="e.g. 22BCS045"
                      required
                    />
                  </div>
                </label>
              </div>
            )}

            <label className="auth-field">
              <span>University Email</span>
              <div className="auth-input-wrap">
                <Mail size={16} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@university.edu"
                  autoComplete="email"
                  required
                />
              </div>
            </label>

            {isRegister && (
              <div className="auth-three-col">
                <label className="auth-field">
                  <span>Course / Branch</span>
                  <div className="auth-input-wrap">
                    <BookOpen size={16} />
                    <input
                      type="text"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      placeholder="B.Tech CSE"
                      required
                    />
                  </div>
                </label>

                <label className="auth-field">
                  <span>Current Semester</span>
                  <div className="auth-input-wrap">
                    <select
                      value={semester}
                      onChange={(e) => setSemester(e.target.value)}
                      required
                    >
                      <option value="">Select</option>
                      {["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"].map(
                        (sem) => (
                          <option key={sem} value={sem}>
                            {sem}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                </label>

                <label className="auth-field">
                  <span>Passing Year</span>
                  <div className="auth-input-wrap">
                    <Calendar size={16} />
                    <input
                      type="text"
                      value={passingYear}
                      onChange={(e) => setPassingYear(e.target.value)}
                      placeholder="2027"
                      required
                    />
                  </div>
                </label>
              </div>
            )}

            <label className="auth-field">
              <span>Password</span>
              <div className="auth-input-wrap">
                <Lock size={16} />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isRegister ? "Minimum 8 characters" : "Enter your password"}
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  minLength={isRegister ? 8 : undefined}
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

            {isRegister && (
              <label className="auth-field">
                <span>Confirm Password</span>
                <div className="auth-input-wrap">
                  <Lock size={16} />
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

            {!isRegister && (
              <div className="auth-login-helpers">
                <label className="remember-check">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <span>Remember me (7 days)</span>
                </label>
                <button
                  type="button"
                  className="auth-switch-link"
                  onClick={() => setShowForgotBox((prev) => !prev)}
                >
                  Forgot password?
                </button>
              </div>
            )}

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={submitting}
            >
              {submitting
                ? isRegister
                  ? "Creating student account..."
                  : "Signing in..."
                : isRegister
                  ? "Register as Student"
                  : "Sign in to Student Dashboard"}
              <ArrowRight size={17} />
            </button>
          </form>

          {showForgotBox && !isRegister && (
            <div className="forgot-box">
              <p>Enter your university email above and click below for reset instructions.</p>
              <button
                type="button"
                className="secondary-btn"
                onClick={handleForgotSubmit}
              >
                Request Password Reset Info
              </button>
            </div>
          )}

          <p className="auth-switch-note">
            {isRegister ? "Already registered?" : "Don't have a student account?"}{" "}
            <button
              type="button"
              className="auth-switch-link"
              onClick={() => switchPortalMode(isRegister ? "login" : "register")}
            >
              {isRegister ? "Student Login" : "Register now"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

export default StudentAuthPage;
