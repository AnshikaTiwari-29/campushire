const Job = require("../models/Job");
const Company = require("../models/Company");
const Application = require("../models/Application");
const Resource = require("../models/Resource");
const CompanyInterest = require("../models/CompanyInterest");
const Notification = require("../models/Notification");
const {
  formatUser,
  evaluateEligibility,
  evaluateRoleEligibility,
} = require("../utils/formatUser");
const { updateOwnProfile } = require("./authController");

/**
 * GET /api/student/dashboard
 * Returns real MongoDB metrics, eligible opportunities, and recent applications for the signed-in student.
 */
const getStudentDashboard = async (req, res) => {
  try {
    const [activeJobs, myApplications] = await Promise.all([
      Job.find({ isActive: true, isPublished: { $ne: false } })
        .populate("company", "name industry location packageRange isActive")
        .sort({ createdAt: -1 })
        .lean(),
      Application.find({ student: req.user._id })
        .populate("job", "title type location ctcOrStipend driveTitle driveDate")
        .populate("company", "name industry")
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const appliedJobIds = new Set(
      myApplications.map((app) => String(app.job?._id || app.job))
    );

    const enrichedJobs = activeJobs
      .filter((job) => !job.company || job.company.isActive !== false)
      .map((job) => {
        const eligibility = evaluateEligibility(req.user, job);
        return {
          ...job,
          ...eligibility,
          hasApplied: appliedJobIds.has(String(job._id)),
        };
      });

    const eligibleCount = enrichedJobs.filter((j) => j.isEligible).length;
    const shortlistedCount = myApplications.filter(
      (a) => a.status === "Shortlisted"
    ).length;
    const selectedCount = myApplications.filter(
      (a) => a.status === "Selected"
    ).length;

    res.status(200).json({
      stats: {
        totalOpportunities: enrichedJobs.length,
        eligibleOpportunities: eligibleCount,
        applicationsSubmitted: myApplications.length,
        shortlistedApplications: shortlistedCount,
        selectedApplications: selectedCount,
      },
      recentApplications: myApplications.slice(0, 5),
      upcomingOpportunities: enrichedJobs.slice(0, 5),
    });
  } catch (error) {
    console.error("Student dashboard error:", error.message);
    res.status(500).json({ message: "Failed to load student dashboard." });
  }
};

/**
 * GET /api/student/profile
 */
const getStudentProfile = (req, res) => {
  res.status(200).json({ user: formatUser(req.user) });
};

/**
 * PUT /api/student/profile
 */
const updateStudentProfile = (req, res) => updateOwnProfile(req, res);

/**
 * GET /api/student/opportunities
 */
const getStudentOpportunities = async (req, res) => {
  try {
    const [jobs, applications] = await Promise.all([
      Job.find({ isActive: true, isPublished: { $ne: false } })
        .populate(
          "company",
          "name slug industry location logoUrl brandColor careersUrl website packageRange isActive lastVerifiedAt"
        )
        .sort({ createdAt: -1 })
        .lean(),
      Application.find({ student: req.user._id }).lean(),
    ]);

    const appByJob = new Map(
      applications.map((app) => [String(app.job), app.status])
    );

    const opportunities = jobs
      .filter((job) => !job.company || job.company.isActive !== false)
      .map((job) => {
        const eligibility = evaluateRoleEligibility(req.user, job);
        const appStatus = appByJob.get(String(job._id)) || null;
        return {
          ...job,
          ...eligibility,
          hasApplied: Boolean(appStatus),
          applicationStatus: appStatus,
        };
      });

    res.status(200).json({ opportunities });
  } catch (error) {
    console.error("Student opportunities error:", error.message);
    res.status(500).json({ message: "Failed to load placement opportunities." });
  }
};

/**
 * GET /api/student/companies
 */
const getStudentCompanies = async (req, res) => {
  try {
    const companies = await Company.find({ isActive: true })
      .sort({ name: 1 })
      .lean();

    const result = companies.map((company) => ({
      ...company,
      ...evaluateEligibility(req.user, company),
    }));

    res.status(200).json({ companies: result });
  } catch (error) {
    console.error("Student companies error:", error.message);
    res.status(500).json({ message: "Failed to load companies." });
  }
};

/**
 * GET /api/student/applications
 */
const getStudentApplications = async (req, res) => {
  try {
    const applications = await Application.find({ student: req.user._id })
      .populate("job", "title type location ctcOrStipend driveTitle driveDate deadline")
      .populate("company", "name industry location")
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({ applications });
  } catch (error) {
    console.error("Student applications error:", error.message);
    res.status(500).json({ message: "Failed to load your applications." });
  }
};

/**
 * POST /api/student/applications
 */
const applyToOpportunity = async (req, res) => {
  try {
    const { jobId, notes } = req.body;
    if (!jobId) {
      return res.status(400).json({ message: "Job ID is required." });
    }

    const job = await Job.findById(jobId).populate("company");
    if (
      !job ||
      !job.isActive ||
      job.isPublished === false ||
      (job.company && job.company.isActive === false)
    ) {
      return res.status(404).json({
        message: "This opportunity is no longer active.",
      });
    }

    const existing = await Application.findOne({
      student: req.user._id,
      job: job._id,
    });
    if (existing) {
      return res.status(409).json({
        message: "You have already applied for this opportunity.",
      });
    }

    const eligibility = evaluateRoleEligibility(req.user, job);
    if (eligibility.eligibilityStatus === "Not Eligible") {
      return res.status(400).json({
        message: `Not eligible: ${eligibility.eligibilityReason}`,
      });
    }

    const application = await Application.create({
      student: req.user._id,
      job: job._id,
      company: job.company._id,
      resumeUrl: req.user.resumeUrl || "",
      notes: typeof notes === "string" ? notes.trim() : "",
      status: "Applied",
    });

    // Sync any active career interest registration for this company
    await CompanyInterest.updateMany(
      {
        student: req.user._id,
        company: job.company._id,
        status: { $nin: ["Withdrawn", "Closed"] },
      },
      {
        $set: {
          status: "Application Submitted",
          latestUpdate: `Application submitted for ${job.title}`,
        },
      }
    );

    const populated = await Application.findById(application._id)
      .populate("job", "title type location ctcOrStipend driveTitle driveDate")
      .populate("company", "name industry location")
      .lean();

    res.status(201).json({
      message: "Application submitted successfully!",
      application: populated,
    });
  } catch (error) {
    console.error("Apply error:", error.message);
    if (error.code === 11000) {
      return res.status(409).json({
        message: "You have already applied for this opportunity.",
      });
    }
    res.status(500).json({ message: "Failed to submit application." });
  }
};

/**
 * GET /api/student/resources
 */
const getStudentResources = async (req, res) => {
  try {
    const filter = { isPublished: true, visibility: { $ne: "archived" } };
    if (req.query.category) {
      filter.category = req.query.category;
    }
    const resources = await Resource.find(filter)
      .sort({ order: 1, createdAt: -1 })
      .lean();
    res.status(200).json({ resources });
  } catch (error) {
    console.error("Student resources error:", error.message);
    res.status(500).json({ message: "Failed to load preparation resources." });
  }
};

/**
 * GET /api/student/notifications
 */
const getStudentNotifications = async (req, res) => {
  try {
    const now = new Date();
    const fiveDaysLater = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000);

    const [persisted, approachingJobs] = await Promise.all([
      Notification.find({ student: req.user._id })
        .populate("company", "name slug industry")
        .populate("job", "title type location deadline")
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      Job.find({
        isActive: true,
        isPublished: { $ne: false },
        deadline: { $gte: now, $lte: fiveDaysLater },
      })
        .populate("company", "name")
        .sort({ deadline: 1 })
        .limit(10)
        .lean(),
    ]);

    const deadlineAlerts = approachingJobs.map((job) => ({
      _id: `deadline-${job._id}`,
      isVirtual: true,
      type: "deadline-approaching",
      title: `Deadline approaching: ${job.title}`,
      message: `${job.company?.name || "Recruiter"} closes applications on ${new Date(
        job.deadline
      ).toLocaleDateString()}.`,
      isRead: false,
      company: job.company,
      job: { _id: job._id, title: job.title, deadline: job.deadline },
      createdAt: job.deadline,
    }));

    const unreadCount =
      persisted.filter((item) => !item.isRead).length + deadlineAlerts.length;

    res.status(200).json({
      notifications: [...persisted, ...deadlineAlerts],
      unreadCount,
    });
  } catch (error) {
    console.error("Student notifications error:", error.message);
    res.status(500).json({ message: "Failed to load notifications." });
  }
};

/**
 * PATCH /api/student/notifications/:id/read
 */
const markNotificationRead = async (req, res) => {
  try {
    const { id } = req.params;
    if (id === "all") {
      await Notification.updateMany(
        { student: req.user._id, isRead: false },
        { $set: { isRead: true } }
      );
      return res.status(200).json({ message: "All notifications marked as read." });
    }

    const updated = await Notification.findOneAndUpdate(
      { _id: id, student: req.user._id },
      { $set: { isRead: true } },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: "Notification not found." });
    }

    res.status(200).json({ notification: updated });
  } catch (error) {
    console.error("Mark notification read error:", error.message);
    res.status(500).json({ message: "Failed to update notification." });
  }
};

module.exports = {
  getStudentDashboard,
  getStudentProfile,
  updateStudentProfile,
  getStudentOpportunities,
  getStudentCompanies,
  getStudentApplications,
  applyToOpportunity,
  getStudentResources,
  getStudentNotifications,
  markNotificationRead,
};
