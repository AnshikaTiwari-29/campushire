import { useRef, useState } from "react";
import {
  ArrowLeft,
  Award,
  BookOpen,
  Camera,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  Hash,
  Link2,
  Mail,
  Phone,
  Save,
  Trash2,
  User,
} from "lucide-react";
import { apiRequest } from "../api/client";

/**
 * Resize an uploaded image file to a compact JPEG data URL for fast storage and navbar rendering.
 */
function resizeImageFile(file, maxSize = 360) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Profile workspace for editing student/admin details and uploading a profile photo.
 */
function ProfileWorkspace({ user, onUserUpdate, onBack, embedded = false }) {
  const fileInputRef = useRef(null);

  const [name, setName] = useState(user.name || "");
  const [rollNumber, setRollNumber] = useState(user.rollNumber || "");
  const [profilePhoto, setProfilePhoto] = useState(user.profilePhoto || "");
  const [photoUrlInput, setPhotoUrlInput] = useState(
    user.profilePhoto?.startsWith("http") ? user.profilePhoto : ""
  );
  const [headline, setHeadline] = useState(user.headline || "");
  const [college, setCollege] = useState(user.college || "");
  const [branch, setBranch] = useState(user.branch || user.degree || "");
  const [academicStream, setAcademicStream] = useState(user.academicStream || "");
  const [specialization, setSpecialization] = useState(user.specialization || "");
  const [semester, setSemester] = useState(user.semester || "");
  const [passingYear, setPassingYear] = useState(
    user.passingYear || user.graduationYear || ""
  );
  const [cgpa, setCgpa] = useState(user.cgpa || "");
  const [phone, setPhone] = useState(user.phone || "");
  const [skillsText, setSkillsText] = useState(
    Array.isArray(user.skills) ? user.skills.join(", ") : ""
  );
  const [bio, setBio] = useState(user.bio || "");
  const [instagramUrl, setInstagramUrl] = useState(user.instagramUrl || "");
  const [linkedinUrl, setLinkedinUrl] = useState(user.linkedinUrl || "");
  const [githubUrl, setGithubUrl] = useState(user.githubUrl || "");
  const [savingSocials, setSavingSocials] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const previewInitial = (name || user.name || "S").trim().charAt(0).toUpperCase();
  const parsedSkills = skillsText
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 20);

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError("");
    setSuccess("");

    if (!file.type.startsWith("image/")) {
      setError("Please select an image file (PNG, JPG, WebP, or GIF).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be smaller than 5 MB.");
      return;
    }

    try {
      const dataUrl = await resizeImageFile(file);
      setProfilePhoto(dataUrl);
      setPhotoUrlInput("");
    } catch (err) {
      setError(err.message || "Failed to process selected image.");
    } finally {
      e.target.value = "";
    }
  };

  const handleApplyPhotoUrl = () => {
    setError("");
    setSuccess("");
    const trimmed = photoUrlInput.trim();
    if (!trimmed) {
      setProfilePhoto("");
      return;
    }
    if (!/^https?:\/\//i.test(trimmed)) {
      setError("Photo URL must start with http:// or https://");
      return;
    }
    setProfilePhoto(trimmed);
  };

  const handleRemovePhoto = () => {
    setProfilePhoto("");
    setPhotoUrlInput("");
    setError("");
    setSuccess("");
  };

  const normalizeExternalUrl = (url) => {
    const trimmed = String(url || "").trim();
    if (!trimmed) return "";
    if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
      return "";
    }
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  };

  const handleSaveSocialLinks = async () => {
    setError("");
    setSuccess("");
    setSavingSocials(true);
    try {
      const endpoint =
        user.role === "student" ? "/api/student/profile" : "/api/auth/profile";
      const data = await apiRequest(endpoint, {
        method: "PUT",
        body: {
          name: (name || user.name || "").trim(),
          instagramUrl: instagramUrl.trim(),
          linkedinUrl: linkedinUrl.trim(),
          githubUrl: githubUrl.trim(),
        },
      });
      onUserUpdate(data.user);
      setInstagramUrl(data.user.instagramUrl || "");
      setLinkedinUrl(data.user.linkedinUrl || "");
      setGithubUrl(data.user.githubUrl || "");
      setSuccess("Social profile links saved!");
    } catch (err) {
      setError(err.message || "Failed to save social links.");
    } finally {
      setSavingSocials(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!name.trim()) {
      setError("Full name is required.");
      return;
    }

    setSaving(true);

    try {
      const endpoint =
        user.role === "student" ? "/api/student/profile" : "/api/auth/profile";
      const data = await apiRequest(endpoint, {
        method: "PUT",
        body: {
          name: name.trim(),
          rollNumber: rollNumber.trim(),
          profilePhoto,
          headline,
          college,
          branch,
          degree: branch,
          academicStream,
          specialization,
          semester,
          passingYear,
          graduationYear: passingYear,
          cgpa,
          phone,
          skills: parsedSkills,
          bio,
          instagramUrl: instagramUrl.trim(),
          linkedinUrl: linkedinUrl.trim(),
          githubUrl: githubUrl.trim(),
        },
      });

      onUserUpdate(data.user);
      setSuccess("Profile saved! Your photo and details are now updated across CampusHire.");
    } catch (err) {
      setError(err.message || "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  };

  const formattedLastLogin = user.lastLoginAt
    ? new Date(user.lastLoginAt).toLocaleString()
    : "Just now";

  return (
    <div className={embedded ? "workspace-embedded" : "workspace-page"}>
      {!embedded && (
        <div className="workspace-topbar">
          <button type="button" className="auth-back workspace-back" onClick={onBack}>
            <ArrowLeft size={16} />
            Back to CampusHire
          </button>

          <span className="workspace-badge">PROFILE WORKSPACE</span>
        </div>
      )}

      <div className="workspace-grid">
        <aside className="workspace-sidebar">
          <div className="workspace-avatar-card">
            <div className="workspace-avatar-wrap">
              {profilePhoto ? (
                <img
                  src={profilePhoto}
                  alt={name || "Profile"}
                  className="workspace-avatar-img"
                />
              ) : (
                <div className="workspace-avatar-fallback">{previewInitial}</div>
              )}

              <button
                type="button"
                className="workspace-avatar-fab"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Upload profile photo"
                title="Upload profile photo"
              >
                <Camera size={16} />
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handlePhotoChange}
              hidden
            />

            <h2>{name.trim() || "Student"}</h2>
            <p className="workspace-headline-preview">
              {headline.trim() || "Add a headline (e.g. B.Tech CSE • Class of 2027)"}
            </p>

            {(instagramUrl.trim() || linkedinUrl.trim() || githubUrl.trim()) && (
              <div className="workspace-social-pills">
                {instagramUrl.trim() && (
                  <a
                    href={normalizeExternalUrl(instagramUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="workspace-social-pill instagram"
                    title="Open Instagram Profile"
                  >
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
                    <span>Instagram</span>
                    <ExternalLink size={11} />
                  </a>
                )}
                {linkedinUrl.trim() && (
                  <a
                    href={normalizeExternalUrl(linkedinUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="workspace-social-pill linkedin"
                    title="Open LinkedIn Profile"
                  >
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/></svg>
                    <span>LinkedIn</span>
                    <ExternalLink size={11} />
                  </a>
                )}
                {githubUrl.trim() && (
                  <a
                    href={normalizeExternalUrl(githubUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="workspace-social-pill github"
                    title="Open GitHub Profile"
                  >
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/></svg>
                    <span>GitHub</span>
                    <ExternalLink size={11} />
                  </a>
                )}
              </div>
            )}

            <div className="workspace-photo-actions">
              <button
                type="button"
                className="workspace-upload-btn"
                onClick={() => fileInputRef.current?.click()}
              >
                <Camera size={15} />
                {profilePhoto ? "Change photo" : "Upload photo"}
              </button>

              {profilePhoto && (
                <button
                  type="button"
                  className="workspace-remove-btn"
                  onClick={handleRemovePhoto}
                >
                  <Trash2 size={15} />
                  Remove
                </button>
              )}
            </div>

            <div className="workspace-url-box">
              <label htmlFor="photo-url-input">Or paste image URL</label>
              <div className="workspace-url-row">
                <Link2 size={15} />
                <input
                  id="photo-url-input"
                  type="url"
                  value={photoUrlInput}
                  onChange={(e) => setPhotoUrlInput(e.target.value)}
                  placeholder="https://example.com/photo.jpg"
                />
                <button type="button" onClick={handleApplyPhotoUrl}>
                  Apply
                </button>
              </div>
            </div>

            <div className="workspace-social-box">
              <div className="workspace-social-head">
                <span>Social &amp; Developer Links</span>
                <button
                  type="button"
                  className="workspace-social-save"
                  onClick={handleSaveSocialLinks}
                  disabled={savingSocials}
                >
                  {savingSocials ? "Saving..." : "Save Links"}
                </button>
              </div>

              <label className="workspace-social-field" htmlFor="instagram-url-input">
                <span className="workspace-social-label">Instagram URL</span>
                <div className="workspace-url-row">
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
                  <input
                    id="instagram-url-input"
                    type="url"
                    value={instagramUrl}
                    onChange={(e) => setInstagramUrl(e.target.value)}
                    placeholder="https://instagram.com/username"
                  />
                  {instagramUrl.trim() && (
                    <a
                      href={normalizeExternalUrl(instagramUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="workspace-social-open"
                      title="View Instagram"
                    >
                      <ExternalLink size={13} />
                    </a>
                  )}
                </div>
              </label>

              <label className="workspace-social-field" htmlFor="linkedin-url-input">
                <span className="workspace-social-label">LinkedIn URL</span>
                <div className="workspace-url-row">
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/></svg>
                  <input
                    id="linkedin-url-input"
                    type="url"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="https://linkedin.com/in/username"
                  />
                  {linkedinUrl.trim() && (
                    <a
                      href={normalizeExternalUrl(linkedinUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="workspace-social-open"
                      title="View LinkedIn"
                    >
                      <ExternalLink size={13} />
                    </a>
                  )}
                </div>
              </label>

              <label className="workspace-social-field" htmlFor="github-url-input">
                <span className="workspace-social-label">GitHub URL</span>
                <div className="workspace-url-row">
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/></svg>
                  <input
                    id="github-url-input"
                    type="url"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    placeholder="https://github.com/username"
                  />
                  {githubUrl.trim() && (
                    <a
                      href={normalizeExternalUrl(githubUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="workspace-social-open"
                      title="View GitHub"
                    >
                      <ExternalLink size={13} />
                    </a>
                  )}
                </div>
              </label>
            </div>
          </div>

          <div className="workspace-meta-card">
            <h3>Navbar Preview</h3>
            <p className="workspace-meta-hint">
              This is how your profile appears in the navigation bar.
            </p>
            <div className="navbar-preview-box">
              <span className="user-pill">
                {profilePhoto ? (
                  <img
                    src={profilePhoto}
                    alt={name || "Profile"}
                    className="user-pill-img"
                  />
                ) : (
                  <span className="user-pill-avatar">{previewInitial}</span>
                )}
                {name.trim() || "Student"}
              </span>
            </div>

            <div className="workspace-meta-list">
              <div>
                <Mail size={15} />
                <span>{user.email}</span>
              </div>
              {(rollNumber || user.rollNumber) && (
                <div>
                  <Hash size={15} />
                  <span>Roll No: {(rollNumber || user.rollNumber).toUpperCase()}</span>
                </div>
              )}
              <div>
                <GraduationCap size={15} />
                <span>Role: {user.role}</span>
              </div>
              <div>
                <CheckCircle2 size={15} />
                <span>Last login: {formattedLastLogin}</span>
              </div>
            </div>
          </div>
        </aside>

        <section className="workspace-editor-card">
          <div className="workspace-editor-header">
            <span className="eyebrow">PERSONAL &amp; ACADEMIC DETAILS</span>
            <h1>Edit your profile</h1>
            <p>
              Keep your profile photo, academic credentials, and skills up to date.
            </p>
          </div>

          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          {success && (
            <div className="workspace-success" role="status">
              <CheckCircle2 size={16} />
              {success}
            </div>
          )}

          <form className="workspace-form" onSubmit={handleSubmit}>
            <div className="workspace-form-grid">
              <label className="auth-field">
                <span>Full Name</span>
                <div className="auth-input-wrap">
                  <User size={16} />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    required
                  />
                </div>
              </label>

              {user.role === "student" && (
                <label className="auth-field">
                  <span>University Roll Number</span>
                  <div className="auth-input-wrap">
                    <Hash size={16} />
                    <input
                      type="text"
                      value={rollNumber}
                      onChange={(e) => setRollNumber(e.target.value)}
                      placeholder="e.g. 22BCS045"
                    />
                  </div>
                </label>
              )}

              <label className="auth-field">
                <span>Phone Number</span>
                <div className="auth-input-wrap">
                  <Phone size={16} />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                  />
                </div>
              </label>

              <label className="auth-field workspace-span-2">
                <span>Headline</span>
                <div className="auth-input-wrap">
                  <Award size={16} />
                  <input
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="e.g. Final Year CSE Student • Full-Stack Developer"
                  />
                </div>
              </label>

              <label className="auth-field">
                <span>College / University</span>
                <div className="auth-input-wrap">
                  <GraduationCap size={16} />
                  <input
                    type="text"
                    value={college}
                    onChange={(e) => setCollege(e.target.value)}
                    placeholder="Enter your university name"
                  />
                </div>
              </label>

              <label className="auth-field">
                <span>Degree / Course</span>
                <div className="auth-input-wrap">
                  <BookOpen size={16} />
                  <input
                    type="text"
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    placeholder="e.g. BBA, B.Com, B.Tech, B.Pharm, BHM"
                  />
                </div>
              </label>

              <label className="auth-field">
                <span>Academic Stream / Branch</span>
                <div className="auth-input-wrap">
                  <input
                    type="text"
                    value={academicStream}
                    onChange={(e) => setAcademicStream(e.target.value)}
                    placeholder="e.g. Finance, CSE, Pharmacy, Hospitality"
                  />
                </div>
              </label>

              <label className="auth-field">
                <span>Specialization (optional)</span>
                <div className="auth-input-wrap">
                  <input
                    type="text"
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    placeholder="e.g. Business Analytics, HR, Taxation"
                  />
                </div>
              </label>

              <label className="auth-field">
                <span>Current Semester</span>
                <div className="auth-input-wrap">
                  <input
                    type="text"
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    placeholder="e.g. 6th"
                  />
                </div>
              </label>

              <label className="auth-field">
                <span>Passing Year</span>
                <div className="auth-input-wrap">
                  <input
                    type="text"
                    value={passingYear}
                    onChange={(e) => setPassingYear(e.target.value)}
                    placeholder="e.g. 2027"
                  />
                </div>
              </label>

              <label className="auth-field">
                <span>CGPA</span>
                <div className="auth-input-wrap">
                  <input
                    type="text"
                    value={cgpa}
                    onChange={(e) => setCgpa(e.target.value)}
                    placeholder="e.g. 8.6"
                  />
                </div>
              </label>

              <label className="auth-field workspace-span-2">
                <span>Skills (comma separated)</span>
                <div className="auth-input-wrap">
                  <input
                    type="text"
                    value={skillsText}
                    onChange={(e) => setSkillsText(e.target.value)}
                    placeholder="React, Node.js, MongoDB, Java, DSA"
                  />
                </div>
                {parsedSkills.length > 0 && (
                  <div className="workspace-skills-preview">
                    {parsedSkills.map((skill) => (
                      <span key={skill} className="workspace-skill-chip">
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </label>

              <label className="auth-field workspace-span-2">
                <span>About / Bio</span>
                <textarea
                  className="workspace-textarea"
                  rows={4}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Share a short summary about your projects, interests, and target roles..."
                />
              </label>
            </div>

            <div className="workspace-form-actions">
              {!embedded && onBack && (
                <button type="button" className="secondary-btn" onClick={onBack}>
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className="workspace-save-btn"
                disabled={saving}
              >
                <Save size={16} />
                {saving ? "Saving changes..." : "Save Profile"}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}

export default ProfileWorkspace;
