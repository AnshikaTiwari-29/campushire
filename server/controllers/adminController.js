const mongoose = require("mongoose");
const User = require("../models/user");
const Company = require("../models/Company");
const Job = require("../models/Job");
const Application = require("../models/Application");
const Resource = require("../models/Resource");
const LearningCategory = require("../models/LearningCategory");
const LearningProgress = require("../models/LearningProgress");
const Bookmark = require("../models/Bookmark");
const PracticeTest = require("../models/PracticeTest");
const TestAttempt = require("../models/TestAttempt");
const LoginLog = require("../models/loginLog");
const CompanyInterest = require("../models/CompanyInterest");
const { INTEREST_STATUSES } = CompanyInterest;
const Notification = require("../models/Notification");
const { formatUser } = require("../utils/formatUser");

const parseList = (val) =>
  Array.isArray(val)
    ? val.map((v) => String(v).trim()).filter(Boolean)
    : typeof val === "string"
      ? val
          .split(",")
          .map((v) => v.trim())
          .filter(Boolean)
      : [];

const toSlug = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const notifyInterestedStudentsForJob = async (companyId, job, type) => {
  const activeInterests = await CompanyInterest.find({
    company: companyId,
    status: { $nin: ["Withdrawn", "Closed"] },
  }).lean();

  if (!activeInterests.length) return;

  const uniqueStudentIds = [...new Set(activeInterests.map((i) => String(i.student)))];
  const companyDoc = await Company.findById(companyId).select("name").lean();
  const companyName = companyDoc?.name || "Partner Organization";

  if (type === "opportunity-published") {
    await CompanyInterest.updateMany(
      {
        company: companyId,
        status: { $in: ["Interest Registered", "Under Review"] },
      },
      {
        $set: {
          status: "Opportunity Available",
          latestUpdate: `${job.title} is now open for evaluation / application.`,
        },
      }
    );

    await Notification.insertMany(
      uniqueStudentIds.map((studentId) => ({
        student: studentId,
        type: "opportunity-published",
        title: `New opportunity at ${companyName}`,
        message: `${job.title} (${job.type || "Role"}) was published. Review role eligibility and apply.`,
        company: companyId,
        job: job._id,
      }))
    );
  } else if (type === "opportunity-closed") {
    await Notification.insertMany(
      uniqueStudentIds.map((studentId) => ({
        student: studentId,
        type: "opportunity-closed",
        title: `Opportunity closed: ${job.title}`,
        message: `${companyName} closed or unpublished ${job.title}.`,
        company: companyId,
        job: job._id,
      }))
    );
  }
};

const ALLOWED_STATUSES = [
  "Applied",
  "Shortlisted",
  "Interview",
  "Selected",
  "Rejected",
];

/**
 * GET /api/admin/dashboard
 * Returns real MongoDB placement metrics and analytics breakdowns.
 */
const getAdminDashboard = async (req, res) => {
  try {
    const [
      totalStudents,
      totalCompanies,
      activeDrives,
      totalApplications,
      studentsShortlisted,
      studentsPlaced,
      recentApplications,
      studentsByBranch,
      applicationsByStatus,
    ] = await Promise.all([
      User.countDocuments({ role: "student" }),
      Company.countDocuments(),
      Job.countDocuments({ isActive: true }),
      Application.countDocuments(),
      Application.countDocuments({ status: "Shortlisted" }),
      Application.countDocuments({ status: "Selected" }),
      Application.find()
        .populate("student", "name email rollNumber branch")
        .populate("job", "title type")
        .populate("company", "name")
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
      User.aggregate([
        { $match: { role: "student" } },
        {
          $group: {
            _id: { $ifNull: ["$branch", "Unspecified"] },
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
      ]),
      Application.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
    ]);

    res.status(200).json({
      stats: {
        totalStudents,
        totalCompanies,
        activeDrives,
        totalApplications,
        studentsShortlisted,
        studentsPlaced,
      },
      recentApplications,
      analytics: {
        studentsByBranch: studentsByBranch.map((b) => ({
          branch: b._id || "Unspecified",
          count: b.count,
        })),
        applicationsByStatus: applicationsByStatus.map((s) => ({
          status: s._id,
          count: s.count,
        })),
      },
    });
  } catch (error) {
    console.error("Admin dashboard error:", error.message);
    res.status(500).json({ message: "Failed to load admin dashboard." });
  }
};

/**
 * GET /api/admin/students
 */
const getStudents = async (req, res) => {
  try {
    const { search = "", branch = "", semester = "", passingYear = "" } = req.query;
    const query = { role: "student" };

    if (branch) query.branch = new RegExp(branch.trim(), "i");
    if (semester) query.semester = semester.trim();
    if (passingYear) query.passingYear = passingYear.trim();

    if (search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      query.$or = [
        { name: regex },
        { email: regex },
        { rollNumber: regex },
        { branch: regex },
      ];
    }

    const students = await User.find(query)
      .select("-password")
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      students: students.map((s) => formatUser(s)),
    });
  } catch (error) {
    console.error("Admin students error:", error.message);
    res.status(500).json({ message: "Failed to load registered students." });
  }
};

/**
 * GET /api/admin/students/:id
 */
const getStudentById = async (req, res) => {
  try {
    const student = await User.findOne({
      _id: req.params.id,
      role: "student",
    }).select("-password");

    if (!student) {
      return res.status(404).json({ message: "Student not found." });
    }

    const applications = await Application.find({ student: student._id })
      .populate("job", "title type location ctcOrStipend")
      .populate("company", "name")
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      student: formatUser(student),
      applications,
    });
  } catch (error) {
    console.error("Admin student detail error:", error.message);
    res.status(500).json({ message: "Failed to load student details." });
  }
};

/**
 * GET /api/admin/companies
 */
const getCompanies = async (req, res) => {
  try {
    const companies = await Company.find().sort({ createdAt: -1 }).lean();
    res.status(200).json({ companies });
  } catch (error) {
    console.error("Admin companies error:", error.message);
    res.status(500).json({ message: "Failed to load companies." });
  }
};

/**
 * POST /api/admin/companies
 */
const createCompany = async (req, res) => {
  try {
    const {
      name,
      industry,
      location,
      headquarters,
      website,
      careersUrl,
      logoUrl,
      brandColor,
      description,
      packageRange,
      minCgpa,
      eligibleBranches,
      careerAreas,
      relevantBackgrounds,
      entryLevelRoles,
      recommendedSkills,
      internshipInfo,
      featured,
      lastVerifiedAt,
    } = req.body;

    if (!name?.trim()) {
      return res.status(400).json({ message: "Company name is required." });
    }

    const cleanName = name.trim();
    const safeInitials = cleanName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w.charAt(0).toUpperCase())
      .join("")
      .replace(/[^A-Z0-9]/g, "") || "CO";
    const accent =
      typeof brandColor === "string" && /^#[0-9a-fA-F]{3,8}$/.test(brandColor.trim())
        ? brandColor.trim()
        : "#0d9488";
    const defaultSvgUrl = `data:image/svg+xml;utf8,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${accent}"/><rect x="3" y="3" width="58" height="58" rx="11" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="1.5"/><text x="32" y="39" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="21" fill="#ffffff">${safeInitials}</text></svg>`
    )}`;

    const company = await Company.create({
      name: cleanName,
      slug: toSlug(cleanName),
      industry: industry?.trim() || "Other Industries",
      location: location?.trim() || "",
      headquarters: headquarters?.trim() || location?.trim() || "",
      website: website?.trim() || "",
      careersUrl: careersUrl?.trim() || website?.trim() || "",
      logoUrl:
        typeof logoUrl === "string" && logoUrl.trim()
          ? logoUrl.trim()
          : defaultSvgUrl,
      brandColor: typeof brandColor === "string" ? brandColor.trim() : accent,
      description: description?.trim() || "",
      packageRange: packageRange?.trim() || "",
      minCgpa: Number(minCgpa) || 0,
      eligibleBranches: parseList(eligibleBranches),
      careerAreas: parseList(careerAreas),
      relevantBackgrounds: parseList(relevantBackgrounds),
      entryLevelRoles: parseList(entryLevelRoles),
      recommendedSkills: parseList(recommendedSkills),
      internshipInfo: typeof internshipInfo === "string" ? internshipInfo.trim() : "",
      featured: Boolean(featured),
      lastVerifiedAt: lastVerifiedAt ? new Date(lastVerifiedAt) : new Date(),
      createdBy: req.user._id,
    });

    res.status(201).json({
      message: "Company added successfully.",
      company,
    });
  } catch (error) {
    console.error("Create company error:", error.message);
    if (error.code === 11000) {
      return res.status(409).json({
        message: "A company with this name already exists.",
      });
    }
    res.status(500).json({ message: "Failed to create company." });
  }
};

/**
 * PUT /api/admin/companies/:id
 */
const updateCompany = async (req, res) => {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) {
      return res.status(404).json({ message: "Company not found." });
    }

    const {
      name,
      industry,
      location,
      headquarters,
      website,
      careersUrl,
      logoUrl,
      brandColor,
      description,
      packageRange,
      minCgpa,
      eligibleBranches,
      careerAreas,
      relevantBackgrounds,
      entryLevelRoles,
      recommendedSkills,
      internshipInfo,
      featured,
      lastVerifiedAt,
      isActive,
    } = req.body;

    if (typeof name === "string" && name.trim()) {
      company.name = name.trim();
      company.slug = toSlug(name.trim());
    }
    if (typeof industry === "string") company.industry = industry.trim();
    if (typeof location === "string") company.location = location.trim();
    if (typeof headquarters === "string") company.headquarters = headquarters.trim();
    if (typeof website === "string") company.website = website.trim();
    if (typeof careersUrl === "string") company.careersUrl = careersUrl.trim();
    if (typeof logoUrl === "string") company.logoUrl = logoUrl.trim();
    if (typeof brandColor === "string") company.brandColor = brandColor.trim();
    if (typeof description === "string") company.description = description.trim();
    if (typeof packageRange === "string") company.packageRange = packageRange.trim();
    if (minCgpa !== undefined) company.minCgpa = Number(minCgpa) || 0;
    if (typeof internshipInfo === "string") company.internshipInfo = internshipInfo.trim();
    if (typeof featured === "boolean") company.featured = featured;
    if (typeof isActive === "boolean") company.isActive = isActive;
    if (lastVerifiedAt !== undefined) {
      company.lastVerifiedAt = lastVerifiedAt ? new Date(lastVerifiedAt) : new Date();
    } else {
      company.lastVerifiedAt = new Date();
    }

    if (eligibleBranches !== undefined) company.eligibleBranches = parseList(eligibleBranches);
    if (careerAreas !== undefined) company.careerAreas = parseList(careerAreas);
    if (relevantBackgrounds !== undefined) {
      company.relevantBackgrounds = parseList(relevantBackgrounds);
    }
    if (entryLevelRoles !== undefined) company.entryLevelRoles = parseList(entryLevelRoles);
    if (recommendedSkills !== undefined) company.recommendedSkills = parseList(recommendedSkills);

    await company.save();

    const activeInterests = await CompanyInterest.find({
      company: company._id,
      status: { $nin: ["Withdrawn", "Closed"] },
    }).lean();
    if (activeInterests.length) {
      const uniqueStudents = [...new Set(activeInterests.map((i) => String(i.student)))];
      await Notification.insertMany(
        uniqueStudents.map((studentId) => ({
          student: studentId,
          type: "company-updated",
          title: `${company.name} profile updated`,
          message: `Verified details or career areas for ${company.name} were updated.`,
          company: company._id,
        }))
      );
    }

    res.status(200).json({
      message: "Company updated successfully.",
      company,
    });
  } catch (error) {
    console.error("Update company error:", error.message);
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Another company with this name already exists.",
      });
    }
    res.status(500).json({ message: "Failed to update company." });
  }
};

/**
 * DELETE /api/admin/companies/:id
 */
const deleteCompany = async (req, res) => {
  try {
    const company = await Company.findByIdAndDelete(req.params.id);
    if (!company) {
      return res.status(404).json({ message: "Company not found." });
    }
    res.status(200).json({ message: "Company deleted successfully." });
  } catch (error) {
    console.error("Delete company error:", error.message);
    res.status(500).json({ message: "Failed to delete company." });
  }
};

/**
 * GET /api/admin/jobs
 */
const getJobs = async (req, res) => {
  try {
    const jobs = await Job.find()
      .populate("company", "name industry location isActive")
      .sort({ createdAt: -1 })
      .lean();
    res.status(200).json({ jobs });
  } catch (error) {
    console.error("Admin jobs error:", error.message);
    res.status(500).json({ message: "Failed to load job opportunities." });
  }
};

/**
 * POST /api/admin/jobs
 */
const createJob = async (req, res) => {
  try {
    const {
      title,
      companyId,
      department,
      type,
      location,
      ctcOrStipend,
      description,
      responsibilities,
      requiredSkills,
      minCgpa,
      eligibleBranches,
      acceptedDegrees,
      acceptedStreams,
      specializations,
      educationLevel,
      minAcademicYear,
      experienceRequired,
      additionalCriteria,
      passingYears,
      driveTitle,
      driveDate,
      applicationOpenDate,
      deadline,
      officialApplyUrl,
      lastVerifiedAt,
      isPublished,
    } = req.body;

    if (!title?.trim() || !companyId || !location?.trim()) {
      return res.status(400).json({
        message: "Job title, company, and location are required.",
      });
    }

    const company = await Company.findById(companyId);
    if (!company) {
      return res.status(404).json({ message: "Selected company not found." });
    }

    const validType = ["Internship", "Full-time", "Part-time"].includes(type)
      ? type
      : "Full-time";
    const publishedFlag = isPublished !== false;

    const job = await Job.create({
      title: title.trim(),
      company: company._id,
      department: typeof department === "string" ? department.trim() : "",
      type: validType,
      location: location.trim(),
      ctcOrStipend: ctcOrStipend?.trim() || "",
      description: description?.trim() || "",
      responsibilities: parseList(responsibilities),
      requiredSkills: parseList(requiredSkills),
      minCgpa: Number(minCgpa) || 0,
      eligibleBranches: parseList(eligibleBranches),
      acceptedDegrees: parseList(acceptedDegrees),
      acceptedStreams: parseList(acceptedStreams),
      specializations: parseList(specializations),
      educationLevel:
        typeof educationLevel === "string" && educationLevel.trim()
          ? educationLevel.trim()
          : "Any",
      minAcademicYear: typeof minAcademicYear === "string" ? minAcademicYear.trim() : "",
      experienceRequired:
        typeof experienceRequired === "string" ? experienceRequired.trim() : "",
      additionalCriteria:
        typeof additionalCriteria === "string" ? additionalCriteria.trim() : "",
      passingYears: parseList(passingYears),
      driveTitle: driveTitle?.trim() || "",
      driveDate: driveDate ? new Date(driveDate) : null,
      applicationOpenDate: applicationOpenDate ? new Date(applicationOpenDate) : null,
      deadline: deadline ? new Date(deadline) : null,
      officialApplyUrl:
        typeof officialApplyUrl === "string" ? officialApplyUrl.trim() : "",
      lastVerifiedAt: lastVerifiedAt ? new Date(lastVerifiedAt) : new Date(),
      isPublished: publishedFlag,
      publishedAt: publishedFlag ? new Date() : null,
      createdBy: req.user._id,
    });

    if (job.isActive && job.isPublished) {
      await notifyInterestedStudentsForJob(company._id, job, "opportunity-published");
    }

    const populated = await Job.findById(job._id)
      .populate("company", "name slug industry location isActive")
      .lean();

    res.status(201).json({
      message: "Opportunity / drive created successfully.",
      job: populated,
    });
  } catch (error) {
    console.error("Create job error:", error.message);
    res.status(500).json({ message: "Failed to create job opportunity." });
  }
};

/**
 * PUT /api/admin/jobs/:id
 */
const updateJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ message: "Opportunity not found." });
    }

    const wasLive = job.isActive && job.isPublished !== false;

    const {
      title,
      department,
      type,
      location,
      ctcOrStipend,
      description,
      responsibilities,
      requiredSkills,
      minCgpa,
      eligibleBranches,
      acceptedDegrees,
      acceptedStreams,
      specializations,
      educationLevel,
      minAcademicYear,
      experienceRequired,
      additionalCriteria,
      passingYears,
      driveTitle,
      driveDate,
      applicationOpenDate,
      deadline,
      officialApplyUrl,
      lastVerifiedAt,
      isActive,
      isPublished,
    } = req.body;

    if (typeof title === "string" && title.trim()) job.title = title.trim();
    if (typeof department === "string") job.department = department.trim();
    if (["Internship", "Full-time", "Part-time"].includes(type)) job.type = type;
    if (typeof location === "string" && location.trim()) {
      job.location = location.trim();
    }
    if (typeof ctcOrStipend === "string") job.ctcOrStipend = ctcOrStipend.trim();
    if (typeof description === "string") job.description = description.trim();
    if (minCgpa !== undefined) job.minCgpa = Number(minCgpa) || 0;
    if (typeof educationLevel === "string") {
      job.educationLevel = educationLevel.trim() || "Any";
    }
    if (typeof minAcademicYear === "string") job.minAcademicYear = minAcademicYear.trim();
    if (typeof experienceRequired === "string") {
      job.experienceRequired = experienceRequired.trim();
    }
    if (typeof additionalCriteria === "string") {
      job.additionalCriteria = additionalCriteria.trim();
    }
    if (typeof driveTitle === "string") job.driveTitle = driveTitle.trim();
    if (driveDate !== undefined) job.driveDate = driveDate ? new Date(driveDate) : null;
    if (applicationOpenDate !== undefined) {
      job.applicationOpenDate = applicationOpenDate
        ? new Date(applicationOpenDate)
        : null;
    }
    if (deadline !== undefined) job.deadline = deadline ? new Date(deadline) : null;
    if (typeof officialApplyUrl === "string") {
      job.officialApplyUrl = officialApplyUrl.trim();
    }
    if (typeof isActive === "boolean") job.isActive = isActive;
    if (typeof isPublished === "boolean") {
      job.isPublished = isPublished;
      if (isPublished && !job.publishedAt) job.publishedAt = new Date();
    }
    job.lastVerifiedAt = lastVerifiedAt ? new Date(lastVerifiedAt) : new Date();

    if (responsibilities !== undefined) job.responsibilities = parseList(responsibilities);
    if (requiredSkills !== undefined) job.requiredSkills = parseList(requiredSkills);
    if (eligibleBranches !== undefined) job.eligibleBranches = parseList(eligibleBranches);
    if (acceptedDegrees !== undefined) job.acceptedDegrees = parseList(acceptedDegrees);
    if (acceptedStreams !== undefined) job.acceptedStreams = parseList(acceptedStreams);
    if (specializations !== undefined) job.specializations = parseList(specializations);
    if (passingYears !== undefined) job.passingYears = parseList(passingYears);

    await job.save();

    const isLiveNow = job.isActive && job.isPublished !== false;
    if (!wasLive && isLiveNow) {
      await notifyInterestedStudentsForJob(job.company, job, "opportunity-published");
    } else if (wasLive && !isLiveNow) {
      await notifyInterestedStudentsForJob(job.company, job, "opportunity-closed");
    }

    const populated = await Job.findById(job._id)
      .populate("company", "name slug industry location isActive")
      .lean();

    res.status(200).json({
      message: "Opportunity updated successfully.",
      job: populated,
    });
  } catch (error) {
    console.error("Update job error:", error.message);
    res.status(500).json({ message: "Failed to update opportunity." });
  }
};

/**
 * PATCH /api/admin/jobs/:id/publish
 */
const togglePublishJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ message: "Opportunity not found." });
    }
    const wasLive = job.isActive && job.isPublished !== false;
    job.isPublished =
      typeof req.body?.isPublished === "boolean"
        ? req.body.isPublished
        : !job.isPublished;
    if (job.isPublished && !job.publishedAt) job.publishedAt = new Date();
    job.lastVerifiedAt = new Date();
    await job.save();

    const isLiveNow = job.isActive && job.isPublished !== false;
    if (!wasLive && isLiveNow) {
      await notifyInterestedStudentsForJob(job.company, job, "opportunity-published");
    } else if (wasLive && !isLiveNow) {
      await notifyInterestedStudentsForJob(job.company, job, "opportunity-closed");
    }

    const populated = await Job.findById(job._id)
      .populate("company", "name slug industry location isActive")
      .lean();

    res.status(200).json({
      message: job.isPublished
        ? "Opportunity published to students."
        : "Opportunity unpublished.",
      job: populated,
    });
  } catch (error) {
    console.error("Toggle publish job error:", error.message);
    res.status(500).json({ message: "Failed to update publication status." });
  }
};

/**
 * GET /api/admin/applications
 */
const getApplications = async (req, res) => {
  try {
    const query = {};
    if (req.query.status && ALLOWED_STATUSES.includes(req.query.status)) {
      query.status = req.query.status;
    }

    const applications = await Application.find(query)
      .populate("student", "name email rollNumber branch semester passingYear cgpa")
      .populate("job", "title type location ctcOrStipend driveTitle")
      .populate("company", "name")
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({ applications });
  } catch (error) {
    console.error("Admin applications error:", error.message);
    res.status(500).json({ message: "Failed to load applications." });
  }
};

/**
 * PUT /api/admin/applications/:id/status
 */
const updateApplicationStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({
        message: `Invalid status. Allowed values: ${ALLOWED_STATUSES.join(", ")}`,
      });
    }

    const application = await Application.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    )
      .populate("student", "name email rollNumber branch semester passingYear cgpa")
      .populate("job", "title type location ctcOrStipend driveTitle")
      .populate("company", "name")
      .lean();

    if (!application) {
      return res.status(404).json({ message: "Application not found." });
    }

    res.status(200).json({
      message: `Application updated to ${status}.`,
      application,
    });
  } catch (error) {
    console.error("Update application status error:", error.message);
    res.status(500).json({ message: "Failed to update application status." });
  }
};

const parseStringArray = (val) => {
  if (Array.isArray(val)) {
    return val.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof val === "string") {
    return val
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
};

const isValidHttpOrEmpty = (url = "") => {
  const trimmed = String(url).trim();
  return !trimmed || /^https?:\/\//i.test(trimmed);
};

/**
 * GET /api/admin/resources
 */
const getResources = async (req, res) => {
  try {
    const query = {};
    if (req.query.category && req.query.category !== "all") {
      query.category = req.query.category;
    }
    if (req.query.published === "true") query.isPublished = true;
    if (req.query.published === "false") query.isPublished = false;
    if (req.query.q) {
      const regex = new RegExp(
        String(req.query.q).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
      query.$or = [{ title: regex }, { topic: regex }, { moduleName: regex }];
    }

    const resources = await Resource.find(query).sort({ createdAt: -1 }).lean();
    res.status(200).json({ resources });
  } catch (error) {
    console.error("Admin resources error:", error.message);
    res.status(500).json({ message: "Failed to load resources." });
  }
};

/**
 * POST /api/admin/resources
 */
const createResource = async (req, res) => {
  try {
    const {
      title,
      description,
      summary,
      category,
      subcategory,
      moduleName,
      topic,
      difficulty,
      resourceType,
      content,
      learningObjectives,
      estimatedDuration,
      externalUrl,
      link,
      attachment,
      tags,
      companyName,
      authorName,
      order,
      isPublished,
      visibility,
    } = req.body;

    const effectiveSummary = (summary || description || "").trim();
    if (!title?.trim() || !effectiveSummary) {
      return res.status(400).json({
        message: "Title and description/summary are required.",
      });
    }

    const effectiveUrl = (externalUrl || link || "").trim();
    if (!isValidHttpOrEmpty(effectiveUrl)) {
      return res.status(400).json({
        message: "External URL must start with http:// or https://",
      });
    }

    if (attachment?.url && !isValidHttpOrEmpty(attachment.url)) {
      return res.status(400).json({
        message: "Attachment URL must start with http:// or https://",
      });
    }

    const publishedFlag =
      typeof isPublished === "boolean"
        ? isPublished
        : visibility !== "draft" && visibility !== "archived";

    const resource = await Resource.create({
      title: title.trim(),
      summary: effectiveSummary,
      description: (description || effectiveSummary).trim(),
      category: String(category || "interview").trim(),
      subcategory: String(subcategory || "").trim(),
      moduleName: String(moduleName || "").trim(),
      topic: String(topic || "").trim(),
      difficulty: ["Beginner", "Intermediate", "Advanced"].includes(difficulty)
        ? difficulty
        : "Beginner",
      resourceType: resourceType || "lesson",
      content: content && typeof content === "object" ? content : {},
      learningObjectives: parseStringArray(learningObjectives),
      estimatedDuration: Math.max(1, Number(estimatedDuration) || 15),
      link: effectiveUrl,
      externalUrl: effectiveUrl,
      attachment: {
        fileName: String(attachment?.fileName || "").trim(),
        url: String(attachment?.url || "").trim(),
        fileType: String(attachment?.fileType || "").trim(),
      },
      tags: parseStringArray(tags),
      companyName: String(companyName || "").trim(),
      authorName: String(authorName || req.user.name || "").trim(),
      order: Number(order) || 0,
      isPublished: publishedFlag,
      visibility: publishedFlag ? "published" : visibility === "archived" ? "archived" : "draft",
      createdBy: req.user._id,
    });

    res.status(201).json({
      message: publishedFlag
        ? "Resource created and published!"
        : "Resource saved as draft.",
      resource,
    });
  } catch (error) {
    console.error("Create resource error:", error.message);
    res.status(500).json({ message: "Failed to create resource." });
  }
};

/**
 * PUT /api/admin/resources/:id
 */
const updateResource = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Resource not found." });
    }

    const resource = await Resource.findById(req.params.id);
    if (!resource) {
      return res.status(404).json({ message: "Resource not found." });
    }

    const {
      title,
      description,
      summary,
      category,
      subcategory,
      moduleName,
      topic,
      difficulty,
      resourceType,
      content,
      learningObjectives,
      estimatedDuration,
      externalUrl,
      link,
      attachment,
      tags,
      companyName,
      authorName,
      order,
      isPublished,
      visibility,
    } = req.body;

    if (typeof title === "string" && title.trim()) resource.title = title.trim();
    if (typeof summary === "string" && summary.trim()) {
      resource.summary = summary.trim();
    }
    if (typeof description === "string") {
      resource.description = description.trim();
      if (!summary && description.trim()) {
        resource.summary = description.trim();
      }
    }
    if (typeof category === "string" && category.trim()) {
      resource.category = category.trim();
    }
    if (typeof subcategory === "string") resource.subcategory = subcategory.trim();
    if (typeof moduleName === "string") resource.moduleName = moduleName.trim();
    if (typeof topic === "string") resource.topic = topic.trim();
    if (["Beginner", "Intermediate", "Advanced"].includes(difficulty)) {
      resource.difficulty = difficulty;
    }
    if (typeof resourceType === "string" && resourceType.trim()) {
      resource.resourceType = resourceType.trim();
    }
    if (content && typeof content === "object") {
      resource.content = {
        ...(resource.content?.toObject ? resource.content.toObject() : resource.content || {}),
        ...content,
      };
    }
    if (learningObjectives !== undefined) {
      resource.learningObjectives = parseStringArray(learningObjectives);
    }
    if (estimatedDuration !== undefined) {
      resource.estimatedDuration = Math.max(1, Number(estimatedDuration) || 15);
    }
    if (externalUrl !== undefined || link !== undefined) {
      const nextUrl = String(externalUrl ?? link ?? "").trim();
      if (!isValidHttpOrEmpty(nextUrl)) {
        return res.status(400).json({
          message: "External URL must start with http:// or https://",
        });
      }
      resource.externalUrl = nextUrl;
      resource.link = nextUrl;
    }
    if (attachment && typeof attachment === "object") {
      if (attachment.url && !isValidHttpOrEmpty(attachment.url)) {
        return res.status(400).json({
          message: "Attachment URL must start with http:// or https://",
        });
      }
      resource.attachment = {
        fileName: String(attachment.fileName || "").trim(),
        url: String(attachment.url || "").trim(),
        fileType: String(attachment.fileType || "").trim(),
      };
    }
    if (tags !== undefined) resource.tags = parseStringArray(tags);
    if (typeof companyName === "string") resource.companyName = companyName.trim();
    if (typeof authorName === "string") resource.authorName = authorName.trim();
    if (order !== undefined) resource.order = Number(order) || 0;
    if (typeof isPublished === "boolean") {
      resource.isPublished = isPublished;
      resource.visibility = isPublished ? "published" : "draft";
    }
    if (["published", "draft", "archived"].includes(visibility)) {
      resource.visibility = visibility;
      resource.isPublished = visibility === "published";
    }

    await resource.save();

    res.status(200).json({
      message: "Resource updated successfully.",
      resource,
    });
  } catch (error) {
    console.error("Update resource error:", error.message);
    res.status(500).json({ message: "Failed to update resource." });
  }
};

/**
 * PATCH /api/admin/resources/:id/publish
 */
const togglePublishResource = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Resource not found." });
    }

    const resource = await Resource.findById(req.params.id);
    if (!resource) {
      return res.status(404).json({ message: "Resource not found." });
    }

    const nextState =
      typeof req.body?.isPublished === "boolean"
        ? req.body.isPublished
        : !resource.isPublished;

    resource.isPublished = nextState;
    resource.visibility = nextState ? "published" : "draft";
    await resource.save();

    res.status(200).json({
      message: nextState
        ? "Resource published to students."
        : "Resource unpublished (hidden from students).",
      resource,
    });
  } catch (error) {
    console.error("Toggle publish error:", error.message);
    res.status(500).json({ message: "Failed to update publication status." });
  }
};

/**
 * DELETE /api/admin/resources/:id
 */
const deleteResource = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Resource not found." });
    }

    const deleted = await Resource.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Resource not found." });
    }

    await Promise.all([
      Bookmark.deleteMany({ resource: deleted._id }),
      LearningProgress.deleteMany({ resource: deleted._id }),
    ]);

    res.status(200).json({ message: "Resource removed." });
  } catch (error) {
    console.error("Delete resource error:", error.message);
    res.status(500).json({ message: "Failed to remove resource." });
  }
};

/**
 * GET /api/admin/categories
 */
const getAdminCategories = async (req, res) => {
  try {
    const categories = await LearningCategory.find().sort({ order: 1, createdAt: 1 }).lean();
    res.status(200).json({ categories });
  } catch (error) {
    console.error("Admin categories error:", error.message);
    res.status(500).json({ message: "Failed to load categories." });
  }
};

/**
 * POST /api/admin/categories
 */
const createAdminCategory = async (req, res) => {
  try {
    const { title, slug, description, difficultyLevel, iconName, order, isPublished } =
      req.body;
    if (!title?.trim() || !description?.trim()) {
      return res.status(400).json({
        message: "Category title and description are required.",
      });
    }

    const computedSlug = (slug || title)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    const category = await LearningCategory.create({
      slug: computedSlug,
      title: title.trim(),
      shortLabel: title.trim(),
      description: description.trim(),
      iconName: iconName || "BookOpen",
      difficultyLevel: difficultyLevel || "Beginner to Advanced",
      order: Number(order) || 10,
      isPublished: typeof isPublished === "boolean" ? isPublished : true,
      createdBy: req.user._id,
    });

    res.status(201).json({
      message: "Learning category created.",
      category,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "A category with this slug already exists.",
      });
    }
    console.error("Create category error:", error.message);
    res.status(500).json({ message: "Failed to create category." });
  }
};

/**
 * GET /api/admin/tests
 */
const getAdminTests = async (req, res) => {
  try {
    const tests = await PracticeTest.find().sort({ createdAt: -1 }).lean();
    res.status(200).json({ tests });
  } catch (error) {
    console.error("Admin tests error:", error.message);
    res.status(500).json({ message: "Failed to load practice tests." });
  }
};

/**
 * POST /api/admin/tests
 */
const createAdminTest = async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      topic,
      difficulty,
      timeLimitMinutes,
      questions,
      isPublished,
    } = req.body;

    if (!title?.trim() || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({
        message: "Test title and at least one question are required.",
      });
    }

    const sanitizedQuestions = questions.map((q) => ({
      prompt: String(q.prompt || "").trim(),
      options: Array.isArray(q.options)
        ? q.options.map((o) => String(o).trim()).filter(Boolean)
        : [],
      correctIndex: Math.max(0, Number(q.correctIndex) || 0),
      explanation: String(q.explanation || "").trim(),
      topic: String(q.topic || topic || "").trim(),
    }));

    const invalid = sanitizedQuestions.some(
      (q) => !q.prompt || q.options.length < 2 || q.correctIndex >= q.options.length
    );
    if (invalid) {
      return res.status(400).json({
        message:
          "Every question must have a prompt, at least 2 options, and a valid correct option index.",
      });
    }

    const test = await PracticeTest.create({
      title: title.trim(),
      description: String(description || "").trim(),
      category: category || "mixed",
      topic: String(topic || "").trim(),
      difficulty: ["Beginner", "Intermediate", "Advanced"].includes(difficulty)
        ? difficulty
        : "Beginner",
      timeLimitMinutes: Math.max(1, Number(timeLimitMinutes) || 15),
      questions: sanitizedQuestions,
      isPublished: typeof isPublished === "boolean" ? isPublished : true,
      createdBy: req.user._id,
    });

    res.status(201).json({
      message: "Practice assessment created.",
      test,
    });
  } catch (error) {
    console.error("Create test error:", error.message);
    res.status(500).json({ message: "Failed to create practice test." });
  }
};

/**
 * PATCH /api/admin/tests/:id/publish
 */
const togglePublishTest = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Practice test not found." });
    }
    const test = await PracticeTest.findById(req.params.id);
    if (!test) {
      return res.status(404).json({ message: "Practice test not found." });
    }
    test.isPublished =
      typeof req.body?.isPublished === "boolean"
        ? req.body.isPublished
        : !test.isPublished;
    await test.save();
    res.status(200).json({
      message: test.isPublished ? "Assessment published." : "Assessment unpublished.",
      test,
    });
  } catch (error) {
    console.error("Toggle test publish error:", error.message);
    res.status(500).json({ message: "Failed to update assessment status." });
  }
};

/**
 * DELETE /api/admin/tests/:id
 */
const deleteAdminTest = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Practice test not found." });
    }
    const deleted = await PracticeTest.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Practice test not found." });
    }
    await TestAttempt.deleteMany({ test: deleted._id });
    res.status(200).json({ message: "Practice assessment removed." });
  } catch (error) {
    console.error("Delete test error:", error.message);
    res.status(500).json({ message: "Failed to delete practice test." });
  }
};

/**
 * GET /api/admin/interests
 * List student career interest registrations + summary analytics.
 */
const getAdminInterests = async (req, res) => {
  try {
    const query = {};
    if (req.query.status && INTEREST_STATUSES.includes(req.query.status)) {
      query.status = req.query.status;
    }
    if (req.query.companyId && mongoose.Types.ObjectId.isValid(req.query.companyId)) {
      query.company = req.query.companyId;
    }

    const interestsRaw = await CompanyInterest.find(query)
      .populate("student", "name email rollNumber degree branch academicStream passingYear cgpa")
      .populate("company", "name slug industry location")
      .sort({ createdAt: -1 })
      .lean();

    const searchQ = String(req.query.search || "").trim().toLowerCase();
    const streamQ = String(req.query.stream || "").trim().toLowerCase();

    const interests = interestsRaw.filter((item) => {
      if (streamQ) {
        const stStream = String(item.academicStream || item.student?.academicStream || "").toLowerCase();
        const stDegree = String(item.degreeProgram || item.student?.degree || "").toLowerCase();
        const stBranch = String(item.student?.branch || "").toLowerCase();
        if (!stStream.includes(streamQ) && !stDegree.includes(streamQ) && !stBranch.includes(streamQ)) {
          return false;
        }
      }
      if (!searchQ) return true;
      return (
        String(item.studentName || item.student?.name || "").toLowerCase().includes(searchQ) ||
        String(item.email || item.student?.email || "").toLowerCase().includes(searchQ) ||
        String(item.company?.name || "").toLowerCase().includes(searchQ) ||
        (item.preferredRoles || []).some((r) => String(r).toLowerCase().includes(searchQ))
      );
    });

    // Analytics breakdowns across all filtered interests
    const byCompany = {};
    const byStream = {};
    const byRole = {};
    const byStatus = {};

    interestsRaw.forEach((item) => {
      const cName = item.company?.name || "Unknown";
      byCompany[cName] = (byCompany[cName] || 0) + 1;

      const sName = item.academicStream || item.degreeProgram || item.student?.degree || "Other";
      byStream[sName] = (byStream[sName] || 0) + 1;

      byStatus[item.status] = (byStatus[item.status] || 0) + 1;

      (item.preferredRoles || []).forEach((role) => {
        byRole[role] = (byRole[role] || 0) + 1;
      });
    });

    res.status(200).json({
      interests,
      analytics: {
        total: interestsRaw.length,
        byStatus,
        topCompanies: Object.entries(byCompany)
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 8),
        byStream: Object.entries(byStream)
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count),
        topRoles: Object.entries(byRole)
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 10),
      },
    });
  } catch (error) {
    console.error("Admin interests error:", error.message);
    res.status(500).json({ message: "Failed to load student interest registrations." });
  }
};

/**
 * PUT /api/admin/interests/:id/status
 */
const updateAdminInterestStatus = async (req, res) => {
  try {
    const { status, adminRemarks, approvedForAdditionalRegistration } = req.body;
    const interest = await CompanyInterest.findById(req.params.id).populate("company", "name");
    if (!interest) {
      return res.status(404).json({ message: "Interest registration not found." });
    }

    if (status && !INTEREST_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid registration status." });
    }

    if (status) {
      interest.status = status;
      interest.latestUpdate = `Placement cell updated status to "${status}".`;
    }
    if (typeof adminRemarks === "string") {
      interest.adminRemarks = adminRemarks.trim();
      if (adminRemarks.trim()) {
        interest.latestUpdate = adminRemarks.trim();
      }
    }
    if (typeof approvedForAdditionalRegistration === "boolean") {
      interest.approvedForAdditionalRegistration = approvedForAdditionalRegistration;
    }

    await interest.save();

    await Notification.create({
      student: interest.student,
      type: "status-updated",
      title: `Interest update: ${interest.company?.name || "Organization"}`,
      message: interest.adminRemarks
        ? `Status: ${interest.status}. Remarks: ${interest.adminRemarks}`
        : `Your career interest status is now "${interest.status}".`,
      company: interest.company?._id || interest.company,
      interest: interest._id,
    });

    res.status(200).json({
      message: "Interest registration updated.",
      interest,
    });
  } catch (error) {
    console.error("Update interest status error:", error.message);
    res.status(500).json({ message: "Failed to update interest registration." });
  }
};

/**
 * GET /api/admin/interests/export
 */
const exportAdminInterests = async (req, res) => {
  try {
    const interests = await CompanyInterest.find()
      .populate("student", "name email rollNumber")
      .populate("company", "name industry")
      .sort({ createdAt: -1 })
      .lean();

    const csvCell = (val) => {
      const str = String(val ?? "").replace(/"/g, '""');
      const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
      return `"${safe}"`;
    };

    const headers = [
      "Student Name",
      "Email",
      "Roll Number",
      "Company",
      "Industry",
      "Degree",
      "Academic Stream",
      "Preferred Roles",
      "Opportunity Type",
      "Preferred Location",
      "Status",
      "Admin Remarks",
      "Submitted Date",
    ];

    const rows = interests.map((item) => [
      csvCell(item.studentName || item.student?.name),
      csvCell(item.email || item.student?.email),
      csvCell(item.rollNumber || item.student?.rollNumber || ""),
      csvCell(item.company?.name || ""),
      csvCell(item.company?.industry || ""),
      csvCell(item.degreeProgram || item.student?.degree || ""),
      csvCell(item.academicStream || item.student?.branch || ""),
      csvCell((item.preferredRoles || []).join(" | ")),
      csvCell(item.preferredEmploymentType || ""),
      csvCell(item.preferredLocation || ""),
      csvCell(item.status || ""),
      csvCell(item.adminRemarks || ""),
      csvCell(item.createdAt ? new Date(item.createdAt).toISOString() : ""),
    ]);

    const csv = [headers.map(csvCell).join(","), ...rows.map((r) => r.join(","))].join("\n");
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="campushire-interests-${Date.now()}.csv"`
    );
    res.status(200).send(csv);
  } catch (error) {
    console.error("Export interests error:", error.message);
    res.status(500).json({ message: "Failed to export interest registrations." });
  }
};

/**
 * GET /api/admin/logs
 */
const getLoginLogs = async (req, res) => {
  try {
    const logs = await LoginLog.find().sort({ createdAt: -1 }).limit(30).lean();
    res.status(200).json({ logs });
  } catch (error) {
    console.error("Admin logs error:", error.message);
    res.status(500).json({ message: "Failed to load login logs." });
  }
};

module.exports = {
  getAdminDashboard,
  getStudents,
  getStudentById,
  getCompanies,
  createCompany,
  updateCompany,
  deleteCompany,
  getJobs,
  createJob,
  updateJob,
  togglePublishJob,
  getApplications,
  updateApplicationStatus,
  getResources,
  createResource,
  updateResource,
  togglePublishResource,
  deleteResource,
  getAdminCategories,
  createAdminCategory,
  getAdminTests,
  createAdminTest,
  togglePublishTest,
  deleteAdminTest,
  getAdminInterests,
  updateAdminInterestStatus,
  exportAdminInterests,
  getLoginLogs,
};
