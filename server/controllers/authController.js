const jwt = require("jsonwebtoken");
const User = require("../models/user");
const LoginLog = require("../models/loginLog");
const { COOKIE_NAME } = require("../middleware/authMiddleware");
const { formatUser } = require("../utils/formatUser");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getCookieOptions = (req, rememberMe = false) => {
  const isSecureContext =
    process.env.NODE_ENV === "production" ||
    Boolean(req?.secure) ||
    req?.headers?.["x-forwarded-proto"] === "https";

  return {
    httpOnly: true,
    secure: isSecureContext,
    sameSite: isSecureContext ? "none" : "lax",
    maxAge: rememberMe ? 7 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000,
    path: "/",
  };
};

const generateToken = (user, rememberMe = false) => {
  return jwt.sign(
    {
      id: user._id,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: rememberMe ? "7d" : "1d" }
  );
};

const setAuthCookie = (req, res, user, rememberMe = false) => {
  const token = generateToken(user, rememberMe);
  res.cookie(COOKIE_NAME, token, getCookieOptions(req, rememberMe));
  return token;
};

const recordAuthLog = async (
  req,
  { user = null, name = "", email, action, status, reason = "" }
) => {
  try {
    const ipAddress =
      req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
      req.socket?.remoteAddress ||
      "";
    const userAgent = req.headers["user-agent"] || "";

    await LoginLog.create({
      user,
      name,
      email,
      action,
      status,
      reason,
      ipAddress,
      userAgent,
    });

    const suffix = reason ? ` (${reason})` : "";
    console.log(
      `[AUTH] ${action.toUpperCase()} ${status.toUpperCase()}: ${email}${suffix}`
    );
  } catch (err) {
    console.error("Auth log error:", err.message);
  }
};

/**
 * POST /api/auth/student/register
 * Public registration always creates a "student" account and rejects duplicate emails/roll numbers.
 */
const studentRegister = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      confirmPassword,
      rollNumber,
      branch,
      semester,
      passingYear,
    } = req.body;

    if (
      !name?.trim() ||
      !email?.trim() ||
      !password ||
      !rollNumber?.trim() ||
      !branch?.trim() ||
      !semester?.trim() ||
      !passingYear?.trim()
    ) {
      return res.status(400).json({
        message: "Please fill in all required registration fields.",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Please enter a valid university email address.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters long.",
      });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({
        message: "Password and Confirm Password do not match.",
      });
    }

    const normalizedRoll = rollNumber.trim().toUpperCase();

    if (!process.env.JWT_SECRET) {
      console.error("[CONFIG ERROR] JWT_SECRET is not configured in environment.");
      return res.status(500).json({
        message: "Server authentication configuration error (JWT_SECRET missing).",
      });
    }

    const [existingEmail, existingRoll] = await Promise.all([
      User.findOne({ email: normalizedEmail }),
      User.findOne({ rollNumber: normalizedRoll }),
    ]);

    if (existingEmail) {
      return res.status(409).json({
        message: "An account with this university email already exists.",
      });
    }

    if (existingRoll) {
      return res.status(409).json({
        message: "An account with this university roll number already exists.",
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: "student",
      rollNumber: normalizedRoll,
      branch: branch.trim(),
      degree: branch.trim(),
      semester: semester.trim(),
      passingYear: String(passingYear).trim(),
      graduationYear: String(passingYear).trim(),
      lastLoginAt: new Date(),
    });

    await recordAuthLog(req, {
      user: user._id,
      name: user.name,
      email: user.email,
      action: "register",
      status: "success",
    });

    const token = setAuthCookie(req, res, user, false);

    res.status(201).json({
      message: "Student registration successful!",
      token,
      user: formatUser(user),
    });
  } catch (error) {
    console.error("Student registration error:", error.message);
    if (error.code === 11000) {
      const dupField = error.keyPattern?.rollNumber
        ? "University Roll Number"
        : error.keyPattern?.email
          ? "university email"
          : "Email or University Roll Number";
      return res.status(409).json({
        message: `An account with this ${dupField} already exists.`,
      });
    }
    res.status(500).json({
      message: "Registration failed. Please try again.",
    });
  }
};

/**
 * Shared portal login handler verifying credentials and expected user role.
 */
const performPortalLogin = async (req, res, expectedRole) => {
  try {
    const { email, password, rememberMe } = req.body;

    if (!email?.trim() || !password) {
      return res.status(400).json({
        message: "Please enter your email and password.",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Please enter a valid email address.",
      });
    }

    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      await recordAuthLog(req, {
        email: normalizedEmail,
        action: "login",
        status: "failed",
        reason: `${expectedRole} login: account not found`,
      });
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    const isPasswordCorrect = await user.comparePassword(password);
    if (!isPasswordCorrect) {
      await recordAuthLog(req, {
        user: user._id,
        name: user.name,
        email: user.email,
        action: "login",
        status: "failed",
        reason: `${expectedRole} login: invalid password`,
      });
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        message: "This account is deactivated. Please contact the placement cell.",
      });
    }

    if (user.role !== expectedRole) {
      await recordAuthLog(req, {
        user: user._id,
        name: user.name,
        email: user.email,
        action: "login",
        status: "failed",
        reason: `Role ${user.role} blocked on ${expectedRole} portal`,
      });
      return res.status(403).json({
        message:
          expectedRole === "admin"
            ? "Access denied. Administrator credentials required."
            : "This account is an Admin account. Please use the Admin Login portal.",
      });
    }

    if (!process.env.JWT_SECRET) {
      console.error("[CONFIG ERROR] JWT_SECRET is not configured in environment.");
      return res.status(500).json({
        message: "Server authentication configuration error (JWT_SECRET missing).",
      });
    }

    user.lastLoginAt = new Date();
    await user.save();

    await recordAuthLog(req, {
      user: user._id,
      name: user.name,
      email: user.email,
      action: "login",
      status: "success",
    });

    const token = setAuthCookie(req, res, user, Boolean(rememberMe));

    res.status(200).json({
      message: "Login successful!",
      token,
      user: formatUser(user),
    });
  } catch (error) {
    console.error("Login error:", error.message);
    res.status(500).json({
      message: "Login failed. Please try again.",
    });
  }
};

const studentLogin = (req, res) => performPortalLogin(req, res, "student");
const adminLogin = (req, res) => performPortalLogin(req, res, "admin");

/**
 * GET /api/auth/me
 */
const getMe = (req, res) => {
  res.status(200).json({
    user: formatUser(req.user),
  });
};

/**
 * POST /api/auth/logout
 */
const logout = (req, res) => {
  const { maxAge: _unused, ...clearOpts } = getCookieOptions(req, false);
  res.clearCookie(COOKIE_NAME, clearOpts);
  res.status(200).json({
    message: "Logged out successfully.",
  });
};

/**
 * POST /api/auth/forgot-password
 */
const forgotPassword = (req, res) => {
  const { email } = req.body;
  if (!email?.trim() || !EMAIL_REGEX.test(email.toLowerCase().trim())) {
    return res.status(400).json({
      message: "Please enter a valid email address.",
    });
  }

  res.status(200).json({
    message:
      "Password reset requests are verified by the University Placement Cell. Please contact placementcell@campushire.edu with your University Roll Number to reset your password.",
  });
};

/**
 * Shared profile update handler for the authenticated user (PUT /api/auth/profile and PUT /api/student/profile).
 */
const updateOwnProfile = async (req, res) => {
  try {
    const {
      name,
      rollNumber,
      profilePhoto,
      headline,
      college,
      degree,
      branch,
      academicStream,
      specialization,
      semester,
      passingYear,
      graduationYear,
      cgpa,
      phone,
      skills,
      bio,
      resumeUrl,
      resumeFileName,
      instagramUrl,
      linkedinUrl,
      githubUrl,
    } = req.body;

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        message: "Full name is required.",
      });
    }

    if (typeof rollNumber === "string") {
      const normalizedRoll = rollNumber.trim().toUpperCase();
      if (normalizedRoll) {
        const duplicateRoll = await User.findOne({
          rollNumber: normalizedRoll,
          _id: { $ne: req.user._id },
        });
        if (duplicateRoll) {
          return res.status(409).json({
            message: "Another account is already registered with this University Roll Number.",
          });
        }
        req.user.rollNumber = normalizedRoll;
      } else if (req.user.role === "student") {
        req.user.rollNumber = undefined;
      }
    }

    if (profilePhoto !== undefined) {
      if (typeof profilePhoto !== "string") {
        return res.status(400).json({
          message: "Invalid profile photo format.",
        });
      }

      const trimmedPhoto = profilePhoto.trim();
      if (trimmedPhoto) {
        const isDataUrl = /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(
          trimmedPhoto
        );
        const isHttpUrl = /^https?:\/\//i.test(trimmedPhoto);

        if (!isDataUrl && !isHttpUrl) {
          return res.status(400).json({
            message: "Profile photo must be a valid image file or HTTP(S) URL.",
          });
        }

        if (trimmedPhoto.length > 3 * 1024 * 1024) {
          return res.status(400).json({
            message: "Profile photo is too large. Please upload a smaller image.",
          });
        }
      }
      req.user.profilePhoto = trimmedPhoto;
    }

    if (resumeUrl !== undefined) {
      if (typeof resumeUrl !== "string") {
        return res.status(400).json({ message: "Invalid resume URL." });
      }
      const trimmedResume = resumeUrl.trim();
      if (trimmedResume && !/^https?:\/\//i.test(trimmedResume)) {
        return res.status(400).json({
          message: "Resume URL must start with http:// or https://",
        });
      }
      req.user.resumeUrl = trimmedResume;
    }

    const validateSocialUrl = (val, label) => {
      if (typeof val !== "string") {
        throw new Error(`Invalid ${label} URL.`);
      }
      const trimmed = val.trim();
      if (!trimmed) return "";
      if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
        throw new Error(`${label} URL must start with http:// or https://`);
      }
      return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    };

    try {
      if (instagramUrl !== undefined) {
        req.user.instagramUrl = validateSocialUrl(instagramUrl, "Instagram");
      }
      if (linkedinUrl !== undefined) {
        req.user.linkedinUrl = validateSocialUrl(linkedinUrl, "LinkedIn");
      }
      if (githubUrl !== undefined) {
        req.user.githubUrl = validateSocialUrl(githubUrl, "GitHub");
      }
    } catch (socialErr) {
      return res.status(400).json({ message: socialErr.message });
    }

    req.user.name = name.trim();
    if (typeof headline === "string") req.user.headline = headline.trim();
    if (typeof college === "string") req.user.college = college.trim();
    if (typeof branch === "string") {
      req.user.branch = branch.trim();
      req.user.degree = branch.trim();
    } else if (typeof degree === "string") {
      req.user.degree = degree.trim();
      req.user.branch = degree.trim();
    }
    if (typeof academicStream === "string") {
      req.user.academicStream = academicStream.trim();
    }
    if (typeof specialization === "string") {
      req.user.specialization = specialization.trim();
    }
    if (typeof semester === "string") req.user.semester = semester.trim();
    if (typeof passingYear === "string") {
      req.user.passingYear = passingYear.trim();
      req.user.graduationYear = passingYear.trim();
    } else if (typeof graduationYear === "string") {
      req.user.graduationYear = graduationYear.trim();
      req.user.passingYear = graduationYear.trim();
    }
    if (typeof cgpa === "string") req.user.cgpa = cgpa.trim();
    if (typeof phone === "string") req.user.phone = phone.trim();
    if (typeof bio === "string") req.user.bio = bio.trim();
    if (typeof resumeFileName === "string") {
      req.user.resumeFileName = resumeFileName.trim();
    }

    if (Array.isArray(skills)) {
      req.user.skills = skills
        .map((s) => String(s).trim())
        .filter(Boolean)
        .slice(0, 20);
    } else if (typeof skills === "string") {
      req.user.skills = skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 20);
    }

    await req.user.save();

    res.status(200).json({
      message: "Profile updated successfully!",
      user: formatUser(req.user),
    });
  } catch (error) {
    console.error("Profile update error:", error.message);
    if (error.code === 11000) {
      return res.status(409).json({
        message: "University Roll Number is already registered to another account.",
      });
    }
    res.status(500).json({
      message: "Failed to update profile. Please try again.",
    });
  }
};

/**
 * PUT /api/auth/change-password
 */
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmNewPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "Current password and new password are required.",
      });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({
        message: "New password must be at least 8 characters long.",
      });
    }
    if (confirmNewPassword !== undefined && newPassword !== confirmNewPassword) {
      return res.status(400).json({
        message: "New password and confirmation do not match.",
      });
    }
    if (currentPassword === newPassword) {
      return res.status(400).json({
        message: "New password must be different from your current password.",
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: "User account not found." });
    }

    const matches = await user.comparePassword(currentPassword);
    if (!matches) {
      return res.status(401).json({
        message: "Current password is incorrect.",
      });
    }

    user.password = newPassword;
    await user.save();

    await recordAuthLog(req, {
      user: user._id,
      name: user.name,
      email: user.email,
      action: "password-change",
      status: "success",
      reason: "Password updated via Account Settings",
    });

    res.status(200).json({
      message: "Password updated successfully!",
    });
  } catch (error) {
    console.error("Change password error:", error.message);
    res.status(500).json({ message: "Failed to change password." });
  }
};

/**
 * PUT /api/auth/preferences
 */
const updatePreferences = async (req, res) => {
  try {
    const { emailAlerts, applicationUpdates, showProfileToRecruiters } =
      req.body;

    req.user.preferences = {
      emailAlerts:
        typeof emailAlerts === "boolean"
          ? emailAlerts
          : req.user.preferences?.emailAlerts !== false,
      applicationUpdates:
        typeof applicationUpdates === "boolean"
          ? applicationUpdates
          : req.user.preferences?.applicationUpdates !== false,
      showProfileToRecruiters:
        typeof showProfileToRecruiters === "boolean"
          ? showProfileToRecruiters
          : req.user.preferences?.showProfileToRecruiters !== false,
    };

    await req.user.save();

    res.status(200).json({
      message: "Preferences saved!",
      user: formatUser(req.user),
    });
  } catch (error) {
    console.error("Update preferences error:", error.message);
    res.status(500).json({ message: "Failed to save preferences." });
  }
};

/**
 * GET /api/auth/activity
 */
const getOwnActivity = async (req, res) => {
  try {
    const logs = await LoginLog.find({
      $or: [{ user: req.user._id }, { email: req.user.email }],
    })
      .sort({ createdAt: -1 })
      .limit(8)
      .lean();

    res.status(200).json({ logs });
  } catch (error) {
    console.error("Own activity error:", error.message);
    res.status(500).json({ message: "Failed to load account activity." });
  }
};

module.exports = {
  studentRegister,
  studentLogin,
  adminLogin,
  getMe,
  logout,
  forgotPassword,
  updateOwnProfile,
  changePassword,
  updatePreferences,
  getOwnActivity,
};
