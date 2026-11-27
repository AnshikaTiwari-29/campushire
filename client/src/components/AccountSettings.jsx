import { useEffect, useState } from "react";
import {
  Bell,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  GraduationCap,
  Hash,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";
import { apiRequest } from "../api/client";

/**
 * Interactive Account & Security Settings workspace backed by MongoDB and JWT APIs.
 */
function AccountSettings({
  user,
  onUserUpdate,
  onEditProfile,
  onLogout,
}) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [pwError, setPwError] = useState("");
  const [pwSuccess, setPwSuccess] = useState("");

  const [prefs, setPrefs] = useState({
    emailAlerts: user.preferences?.emailAlerts !== false,
    applicationUpdates: user.preferences?.applicationUpdates !== false,
    showProfileToRecruiters:
      user.preferences?.showProfileToRecruiters !== false,
  });
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefNotice, setPrefNotice] = useState("");
  const [prefError, setPrefError] = useState("");

  const [activity, setActivity] = useState([]);
  const [loadingActivity, setLoadingActivity] = useState(true);

  useEffect(() => {
    let cancelled = false;
    apiRequest("/api/auth/activity")
      .then((data) => {
        if (!cancelled) setActivity(data.logs || []);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingActivity(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPwError("");
    setPwSuccess("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPwError("Please fill in all password fields.");
      return;
    }
    if (newPassword.length < 8) {
      setPwError("New password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError("New password and confirmation do not match.");
      return;
    }

    setSavingPassword(true);
    try {
      const data = await apiRequest("/api/auth/change-password", {
        method: "PUT",
        body: {
          currentPassword,
          newPassword,
          confirmNewPassword: confirmPassword,
        },
      });
      setPwSuccess(data.message || "Password updated successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      const logData = await apiRequest("/api/auth/activity").catch(() => null);
      if (logData?.logs) setActivity(logData.logs);
    } catch (err) {
      setPwError(err.message || "Failed to update password.");
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSavePrefs = async (e) => {
    e.preventDefault();
    setPrefError("");
    setPrefNotice("");
    setSavingPrefs(true);
    try {
      const data = await apiRequest("/api/auth/preferences", {
        method: "PUT",
        body: prefs,
      });
      if (data.user && onUserUpdate) onUserUpdate(data.user);
      setPrefNotice(data.message || "Preferences saved.");
    } catch (err) {
      setPrefError(err.message || "Failed to save preferences.");
    } finally {
      setSavingPrefs(false);
    }
  };

  const userInitial = user?.name ? user.name.trim().charAt(0).toUpperCase() : "U";

  return (
    <div className="settings-stack">
      <div className="dash-two-col">
        {/* Account Overview Card */}
        <div className="dash-panel">
          <div className="dash-panel-head">
            <div>
              <h2>Account &amp; Security Settings</h2>
              <p>Identity, role verification, and session details.</p>
            </div>
            <span className="status-pill eligible">
              {user.isActive !== false ? "Active" : "Inactive"}
            </span>
          </div>

          <div className="settings-identity-box">
            {user.profilePhoto ? (
              <img
                src={user.profilePhoto}
                alt={user.name}
                className="settings-avatar-img"
              />
            ) : (
              <span className="settings-avatar-fallback">{userInitial}</span>
            )}
            <div>
              <h3>{user.name}</h3>
              <p>{user.email}</p>
              <span className="status-pill neutral">{user.role} account</span>
            </div>
          </div>

          <div className="workspace-meta-list">
            <div>
              <User size={15} />
              <span>Full Name: {user.name}</span>
            </div>
            <div>
              <Mail size={15} />
              <span>Email: {user.email}</span>
            </div>
            {user.rollNumber && (
              <div>
                <Hash size={15} />
                <span>University Roll Number: {user.rollNumber}</span>
              </div>
            )}
            {(user.branch || user.passingYear) && (
              <div>
                <GraduationCap size={15} />
                <span>
                  {user.branch || "Branch N/A"}
                  {user.semester ? ` • ${user.semester} Sem` : ""}
                  {user.passingYear ? ` • Class of ${user.passingYear}` : ""}
                </span>
              </div>
            )}
            <div>
              <ShieldCheck size={15} />
              <span>Auth Method: JWT (HTTP-only secure cookie)</span>
            </div>
            <div>
              <Clock size={15} />
              <span>
                Last Login:{" "}
                {user.lastLoginAt
                  ? new Date(user.lastLoginAt).toLocaleString()
                  : "Active session"}
              </span>
            </div>
          </div>

          <div className="settings-card-actions">
            {onEditProfile && (
              <button
                type="button"
                className="secondary-btn"
                onClick={onEditProfile}
              >
                <User size={15} />
                Edit Profile
              </button>
            )}
            <button
              type="button"
              className="logout-btn"
              onClick={onLogout}
            >
              <LogOut size={15} />
              Sign Out
            </button>
          </div>
        </div>

        {/* Change Password Card */}
        <div className="dash-panel">
          <div className="dash-panel-head">
            <div>
              <h2>
                <KeyRound size={17} /> Password &amp; Security
              </h2>
              <p>Update your account password securely (minimum 8 characters).</p>
            </div>
          </div>

          {pwError && (
            <div className="auth-error" role="alert">
              {pwError}
            </div>
          )}
          {pwSuccess && (
            <div className="workspace-success" role="status">
              <CheckCircle2 size={16} />
              {pwSuccess}
            </div>
          )}

          <form className="workspace-form" onSubmit={handlePasswordSubmit}>
            <div className="settings-form-stack">
              <label className="auth-field">
                <span>Current Password</span>
                <div className="auth-input-wrap">
                  <Lock size={15} />
                  <input
                    type={showPasswords ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPasswords((p) => !p)}
                    aria-label={showPasswords ? "Hide passwords" : "Show passwords"}
                  >
                    {showPasswords ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </label>

              <label className="auth-field">
                <span>New Password</span>
                <div className="auth-input-wrap">
                  <Lock size={15} />
                  <input
                    type={showPasswords ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                </div>
              </label>

              <label className="auth-field">
                <span>Confirm New Password</span>
                <div className="auth-input-wrap">
                  <Lock size={15} />
                  <input
                    type={showPasswords ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                </div>
              </label>
            </div>

            <div className="workspace-form-actions">
              <button
                type="submit"
                className="workspace-save-btn"
                disabled={savingPassword}
              >
                <KeyRound size={15} />
                {savingPassword ? "Updating..." : "Update Password"}
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className="dash-two-col">
        {/* Notification & Privacy Preferences Card */}
        <div className="dash-panel">
          <div className="dash-panel-head">
            <div>
              <h2>
                <Bell size={17} /> Notification &amp; Privacy Preferences
              </h2>
              <p>Manage placement alerts and profile visibility preferences.</p>
            </div>
          </div>

          {prefError && <div className="auth-error">{prefError}</div>}
          {prefNotice && (
            <div className="workspace-success">
              <CheckCircle2 size={16} />
              {prefNotice}
            </div>
          )}

          <form className="workspace-form" onSubmit={handleSavePrefs}>
            <div className="settings-toggle-list">
              <label className="settings-toggle-item">
                <div>
                  <strong>Placement Drive Alerts</strong>
                  <span>Receive notifications for new eligible opportunities</span>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.emailAlerts}
                  onChange={(e) =>
                    setPrefs((p) => ({ ...p, emailAlerts: e.target.checked }))
                  }
                />
              </label>

              <label className="settings-toggle-item">
                <div>
                  <strong>Application Status Updates</strong>
                  <span>Alerts when applications move to Shortlisted or Selected</span>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.applicationUpdates}
                  onChange={(e) =>
                    setPrefs((p) => ({
                      ...p,
                      applicationUpdates: e.target.checked,
                    }))
                  }
                />
              </label>

              {user.role === "student" && (
                <label className="settings-toggle-item">
                  <div>
                    <strong>Placement Cell Profile Visibility</strong>
                    <span>Allow administrators to review your profile &amp; resume</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.showProfileToRecruiters}
                    onChange={(e) =>
                      setPrefs((p) => ({
                        ...p,
                        showProfileToRecruiters: e.target.checked,
                      }))
                    }
                  />
                </label>
              )}
            </div>

            <div className="workspace-form-actions">
              <button
                type="submit"
                className="workspace-save-btn"
                disabled={savingPrefs}
              >
                {savingPrefs ? "Saving..." : "Save Preferences"}
              </button>
            </div>
          </form>
        </div>

        {/* Recent Login & Security Activity */}
        <div className="dash-panel">
          <div className="dash-panel-head">
            <div>
              <h2>Recent Security Activity</h2>
              <p>Latest sign-ins and password updates on your account.</p>
            </div>
          </div>

          {loadingActivity ? (
            <p className="dash-muted-line">Loading activity history...</p>
          ) : activity.length > 0 ? (
            <div className="dash-list">
              {activity.map((log) => (
                <div className="dash-list-row" key={log._id}>
                  <div>
                    <strong>
                      {log.action === "password-change"
                        ? "Password Updated"
                        : log.action === "register"
                          ? "Account Registered"
                          : "Account Login"}
                    </strong>
                    <span>
                      {log.reason || (log.ipAddress ? `IP: ${log.ipAddress}` : "Verified session")}
                    </span>
                  </div>
                  <div className="settings-log-right">
                    <span
                      className={`status-pill ${
                        log.status === "success" ? "eligible" : "warning"
                      }`}
                    >
                      {log.status}
                    </span>
                    <small>{new Date(log.createdAt).toLocaleString()}</small>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="dash-muted-line">No recent login activity recorded yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default AccountSettings;
