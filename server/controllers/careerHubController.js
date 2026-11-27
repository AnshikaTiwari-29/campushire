const mongoose = require("mongoose");
const Company = require("../models/Company");
const Job = require("../models/Job");
const Application = require("../models/Application");
const CompanyInterest = require("../models/CompanyInterest");
const Notification = require("../models/Notification");
const { evaluateRoleEligibility } = require("../utils/formatUser");

const INDUSTRIES = [
  "IT & Technology",
  "Consulting",
  "Banking & Finance",
  "E-commerce",
  "FMCG",
  "Manufacturing",
  "Retail",
  "Healthcare",
  "Pharmaceutical",
  "Aviation",
  "Hospitality",
  "Telecommunications",
  "Education",
  "Media & Entertainment",
  "Logistics",
  "Agriculture",
  "Other Industries",
];

const parseCsv = (val) =>
  Array.isArray(val)
    ? val.map((v) => String(v).trim()).filter(Boolean)
    : typeof val === "string"
      ? val
          .split(",")
          .map((v) => v.trim())
          .filter(Boolean)
      : [];

/**
 * GET /api/v1/companies/industries
 */
const getCompanyIndustries = async (req, res) => {
  try {
    const counts = await Company.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: "$industry", count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [c._id, c.count]));
    const industries = INDUSTRIES.map((name) => ({
      name,
      count: countMap.get(name) || 0,
    }));
    res.status(200).json({ industries });
  } catch (error) {
    console.error("Get industries error:", error.message);
    res.status(500).json({ message: "Failed to load industries." });
  }
};

/**
 * GET /api/v1/companies & /api/v1/companies/search
 */
const listCompanies = async (req, res) => {
  try {
    const {
      industry = "",
      location = "",
      search = "",
      role = "",
      skill = "",
      degree = "",
      qualification = "",
      employmentType = "",
      opportunityType = "",
      featured = "",
      page = "1",
      limit = "60",
    } = req.query;

    const effDegree = degree || qualification || "";
    const effEmploymentType = employmentType || opportunityType || "";

    const query = { isActive: true };
    if (industry && industry !== "All") {
      query.industry = industry;
    }
    if (featured === "true") {
      query.featured = true;
    }
    if (location.trim()) {
      const locRegex = new RegExp(
        location.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
      query.$and = query.$and || [];
      query.$and.push({
        $or: [{ location: locRegex }, { headquarters: locRegex }],
      });
    }
    if (search.trim()) {
      const sRegex = new RegExp(
        search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
      query.$and = query.$and || [];
      query.$and.push({
        $or: [
          { name: sRegex },
          { industry: sRegex },
          { description: sRegex },
          { careerAreas: sRegex },
          { entryLevelRoles: sRegex },
          { recommendedSkills: sRegex },
          { relevantBackgrounds: sRegex },
        ],
      });
    }
    if (role.trim()) {
      const rRegex = new RegExp(
        role.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
      query.$and = query.$and || [];
      query.$and.push({
        $or: [{ careerAreas: rRegex }, { entryLevelRoles: rRegex }],
      });
    }
    if (skill.trim()) {
      const skRegex = new RegExp(
        skill.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
      query.recommendedSkills = skRegex;
    }
    if (effDegree.trim()) {
      const dRegex = new RegExp(
        effDegree.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
      query.relevantBackgrounds = dRegex;
    }

    const [companies, activeJobs, studentInterests, totalApplications] =
      await Promise.all([
        Company.find(query).sort({ featured: -1, name: 1 }).lean(),
        Job.find({ isActive: true, isPublished: true }).lean(),
        CompanyInterest.find({
          student: req.user._id,
          status: { $ne: "Withdrawn" },
        }).lean(),
        CompanyInterest.countDocuments({
          student: req.user._id,
          status: { $ne: "Withdrawn" },
        }),
      ]);

    const jobsByCompany = new Map();
    for (const job of activeJobs) {
      if (
        effEmploymentType &&
        effEmploymentType !== "All" &&
        job.type !== effEmploymentType
      ) {
        continue;
      }
      const key = String(job.company);
      if (!jobsByCompany.has(key)) jobsByCompany.set(key, []);
      jobsByCompany.get(key).push(job);
    }

    const interestByCompany = new Map(
      studentInterests.map((i) => [String(i.company), i])
    );

    let enriched = companies.map((comp) => {
      const compJobs = jobsByCompany.get(String(comp._id)) || [];
      const interest = interestByCompany.get(String(comp._id));
      return {
        ...comp,
        activeOpportunityCount: compJobs.length,
        openOpportunitiesCount: compJobs.length,
        hasRegisteredInterest: Boolean(interest),
        interestId: interest?._id || null,
        interestStatus: interest?.status || null,
      };
    });

    if (effEmploymentType && effEmploymentType !== "All") {
      if (effEmploymentType === "Internship") {
        enriched = enriched.filter(
          (c) =>
            c.activeOpportunityCount > 0 ||
            /intern/i.test(c.internshipInfo || "")
        );
      } else {
        enriched = enriched.filter((c) => c.activeOpportunityCount > 0);
      }
    }

    const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 60));
    const total = enriched.length;
    const paged = enriched.slice((pageNum - 1) * limitNum, pageNum * limitNum);

    const [totalCompaniesCount, totalAvailableOpps] = await Promise.all([
      Company.countDocuments({ isActive: true }),
      Job.countDocuments({ isActive: true, isPublished: true }),
    ]);

    res.status(200).json({
      companies: paged,
      stats: {
        totalCompanies: totalCompaniesCount,
        availableOpportunities: totalAvailableOpps,
        companiesFollowed: studentInterests.length,
        interestRegistrations: totalApplications,
      },
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (error) {
    console.error("List companies error:", error.message);
    res.status(500).json({ message: "Failed to load company directory." });
  }
};

const findActiveCompanyByIdentifier = async (identifier) => {
  const clean = String(identifier || "").trim();
  if (!clean) return null;
  if (mongoose.Types.ObjectId.isValid(clean)) {
    const byId = await Company.findOne({ _id: clean, isActive: true }).lean();
    if (byId) return byId;
  }
  return Company.findOne({ slug: clean, isActive: true }).lean();
};

/**
 * GET /api/v1/companies/:id
 * Supports ObjectId or slug.
 */
const getCompanyProfile = async (req, res) => {
  try {
    const company = await findActiveCompanyByIdentifier(req.params.id);

    if (!company) {
      return res.status(404).json({ message: "Company not found." });
    }

    const [jobs, applications, interest] = await Promise.all([
      Job.find({
        company: company._id,
        isActive: true,
        isPublished: true,
      })
        .sort({ createdAt: -1 })
        .lean(),
      Application.find({
        student: req.user._id,
        company: company._id,
      }).lean(),
      CompanyInterest.findOne({
        student: req.user._id,
        company: company._id,
        status: { $nin: ["Withdrawn", "Closed"] },
      }).lean(),
    ]);

    const appByJob = new Map(
      applications.map((a) => [String(a.job), a.status])
    );

    const opportunities = jobs.map((job) => {
      const eligibility = evaluateRoleEligibility(req.user, job);
      const appStatus = appByJob.get(String(job._id)) || null;
      return {
        ...job,
        ...eligibility,
        hasApplied: Boolean(appStatus),
        applicationStatus: appStatus,
      };
    });

    res.status(200).json({
      company: {
        ...company,
        activeOpportunityCount: opportunities.length,
        openOpportunitiesCount: opportunities.length,
      },
      opportunities,
      studentInterest: interest || null,
      myInterest: interest || null,
    });
  } catch (error) {
    console.error("Get company profile error:", error.message);
    res.status(500).json({ message: "Failed to load company profile." });
  }
};

/**
 * POST /api/v1/company-interests & POST /api/v1/companies/:id/interest
 */
const registerCompanyInterest = async (req, res) => {
  try {
    const {
      companyId,
      studentName,
      fullName,
      email,
      rollNumber,
      collegeName,
      college,
      degreeProgram,
      degree,
      academicStream,
      branch,
      specialization,
      currentSemesterYear,
      graduationYear,
      cgpaOrPercentage,
      preferredIndustries,
      preferredRoles,
      preferredLocation,
      preferredEmploymentType,
      opportunityType,
      skills,
      interestStatement,
      statement,
    } = req.body;

    const identifier = req.params.id || companyId;
    const company = await findActiveCompanyByIdentifier(identifier);
    if (!company) {
      return res.status(404).json({ message: "Selected company not found." });
    }

    const rolesArr = parseCsv(preferredRoles);
    if (rolesArr.length === 0) {
      return res.status(400).json({
        message: "Please select at least one preferred career interest or role.",
      });
    }

    const finalDegree = (
      degreeProgram ||
      degree ||
      req.user.degree ||
      req.user.branch ||
      ""
    ).trim();
    if (!finalDegree) {
      return res.status(400).json({
        message: "Degree / academic program is required.",
      });
    }

    const rawEmpType = preferredEmploymentType || opportunityType || "Any";
    const finalEmpType =
      rawEmpType === "Any" ? "Internship or Full-time" : rawEmpType;
    const finalStatement = (
      interestStatement ||
      statement ||
      `Interested in exploring ${rolesArr.join(", ")} opportunities at ${company.name}.`
    ).trim();

    const existingActive = await CompanyInterest.findOne({
      student: req.user._id,
      company: company._id,
      status: { $nin: ["Withdrawn", "Closed"] },
    });

    if (existingActive && !existingActive.approvedForAdditionalRegistration) {
      return res.status(409).json({
        message:
          "You already have an active interest registration for this company. You can update your preferences under My Career Interests.",
      });
    }

    const interest = await CompanyInterest.create({
      student: req.user._id,
      company: company._id,
      studentName: (studentName || fullName || req.user.name || "").trim(),
      email: (email || req.user.email || "").trim().toLowerCase(),
      rollNumber: (rollNumber || req.user.rollNumber || "").trim(),
      collegeName: (collegeName || college || req.user.college || "").trim(),
      degreeProgram: finalDegree,
      academicStream: (
        academicStream ||
        branch ||
        req.user.academicStream ||
        req.user.branch ||
        ""
      ).trim(),
      specialization: (specialization || req.user.specialization || "").trim(),
      currentSemesterYear: (currentSemesterYear || req.user.semester || "").trim(),
      graduationYear: (graduationYear || req.user.passingYear || "").trim(),
      cgpaOrPercentage: (cgpaOrPercentage || req.user.cgpa || "").trim(),
      preferredIndustries:
        parseCsv(preferredIndustries).length > 0
          ? parseCsv(preferredIndustries)
          : [company.industry],
      preferredRoles: rolesArr,
      preferredLocation: String(preferredLocation || "").trim(),
      preferredEmploymentType: finalEmpType,
      skills:
        parseCsv(skills).length > 0 ? parseCsv(skills) : req.user.skills || [],
      interestStatement: finalStatement,
      status: "Interest Registered",
      latestUpdate:
        "Your interest has been registered. You will be able to apply when a relevant opportunity becomes available.",
    });

    await Notification.create({
      student: req.user._id,
      type: "interest-registered",
      title: `Interest Registered: ${company.name}`,
      message: `Your career interest in ${company.name} (${rolesArr.join(", ")}) has been registered.`,
      company: company._id,
      interest: interest._id,
    });

    const populated = await CompanyInterest.findById(interest._id)
      .populate(
        "company",
        "name logoUrl brandColor industry location website careersUrl"
      )
      .lean();

    res.status(201).json({
      message:
        "Your interest has been registered. You will be able to apply when a relevant opportunity becomes available.",
      interest: populated,
    });
  } catch (error) {
    console.error("Register company interest error:", error.message);
    res.status(500).json({ message: "Failed to register company interest." });
  }
};

/**
 * GET /api/v1/company-interests/my-interests
 */
const getMyInterests = async (req, res) => {
  try {
    const [interests, activeJobs] = await Promise.all([
      CompanyInterest.find({ student: req.user._id })
        .populate(
          "company",
          "name logoUrl brandColor industry location website careersUrl isActive"
        )
        .sort({ updatedAt: -1 })
        .lean(),
      Job.find({ isActive: true, isPublished: true }).lean(),
    ]);

    const jobCountByCompany = new Map();
    for (const j of activeJobs) {
      const k = String(j.company);
      jobCountByCompany.set(k, (jobCountByCompany.get(k) || 0) + 1);
    }

    const enriched = interests.map((item) => ({
      ...item,
      relevantOpportunityCount:
        jobCountByCompany.get(String(item.company?._id || item.company)) || 0,
    }));

    res.status(200).json({ interests: enriched });
  } catch (error) {
    console.error("Get my interests error:", error.message);
    res.status(500).json({ message: "Failed to load your career interests." });
  }
};

/**
 * GET /api/v1/company-interests/:id
 */
const getInterestById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Interest registration not found." });
    }

    const interest = await CompanyInterest.findById(req.params.id)
      .populate("company", "name logoUrl brandColor industry location website")
      .lean();

    if (!interest) {
      return res.status(404).json({ message: "Interest registration not found." });
    }

    if (String(interest.student) !== String(req.user._id)) {
      return res.status(403).json({
        message: "Forbidden: You cannot access another student's registration.",
      });
    }

    res.status(200).json({ interest });
  } catch (error) {
    console.error("Get interest by id error:", error.message);
    res.status(500).json({ message: "Failed to load registration details." });
  }
};

/**
 * PATCH /api/v1/company-interests/:id
 */
const updateOwnInterest = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Interest registration not found." });
    }

    const interest = await CompanyInterest.findById(req.params.id);
    if (!interest) {
      return res.status(404).json({ message: "Interest registration not found." });
    }

    if (String(interest.student) !== String(req.user._id)) {
      return res.status(403).json({
        message: "Forbidden: You cannot modify another student's registration.",
      });
    }

    const {
      preferredRoles,
      preferredLocation,
      preferredEmploymentType,
      opportunityType,
      skills,
      interestStatement,
      statement,
      degreeProgram,
      degree,
      academicStream,
      branch,
      specialization,
    } = req.body;

    if (preferredRoles !== undefined) {
      const roles = parseCsv(preferredRoles);
      if (roles.length === 0) {
        return res.status(400).json({
          message: "Select at least one career interest.",
        });
      }
      interest.preferredRoles = roles;
    }
    if (typeof preferredLocation === "string") {
      interest.preferredLocation = preferredLocation.trim();
    }
    const nextEmpType = preferredEmploymentType || opportunityType;
    if (typeof nextEmpType === "string" && nextEmpType.trim()) {
      interest.preferredEmploymentType =
        nextEmpType === "Any" ? "Internship or Full-time" : nextEmpType;
    }
    if (skills !== undefined) interest.skills = parseCsv(skills);
    const nextStatement = interestStatement ?? statement;
    if (typeof nextStatement === "string" && nextStatement.trim()) {
      interest.interestStatement = nextStatement.trim();
    }
    const nextDegree = degreeProgram ?? degree;
    if (typeof nextDegree === "string" && nextDegree.trim()) {
      interest.degreeProgram = nextDegree.trim();
    }
    const nextStream = academicStream ?? branch;
    if (typeof nextStream === "string") {
      interest.academicStream = nextStream.trim();
    }
    if (typeof specialization === "string") {
      interest.specialization = specialization.trim();
    }

    interest.latestUpdate = "Interest preferences updated by student.";
    await interest.save();

    const populated = await CompanyInterest.findById(interest._id)
      .populate("company", "name logoUrl brandColor industry location website")
      .lean();

    res.status(200).json({
      message: "Interest preferences updated!",
      interest: populated,
    });
  } catch (error) {
    console.error("Update interest error:", error.message);
    res.status(500).json({ message: "Failed to update interest preferences." });
  }
};

/**
 * DELETE /api/v1/company-interests/:id
 * Withdraws the authenticated student's interest registration.
 */
const withdrawOwnInterest = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Interest registration not found." });
    }

    const interest = await CompanyInterest.findById(req.params.id);
    if (!interest) {
      return res.status(404).json({ message: "Interest registration not found." });
    }

    if (String(interest.student) !== String(req.user._id)) {
      return res.status(403).json({
        message: "Forbidden: You cannot withdraw another student's registration.",
      });
    }

    interest.status = "Withdrawn";
    interest.latestUpdate = "Withdrawn by student.";
    await interest.save();

    res.status(200).json({
      message: "Interest registration withdrawn.",
      interest,
    });
  } catch (error) {
    console.error("Withdraw interest error:", error.message);
    res.status(500).json({ message: "Failed to withdraw registration." });
  }
};

/**
 * GET /api/v1/opportunities
 */
const listVerifiedOpportunities = async (req, res) => {
  try {
    const {
      search = "",
      industry = "",
      location = "",
      type = "",
      degree = "",
      eligibility = "",
    } = req.query;

    const query = { isActive: true, isPublished: true };
    if (type && type !== "All") {
      query.type = type;
    }
    if (location.trim()) {
      query.location = new RegExp(
        location.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
    }

    const [jobs, applications] = await Promise.all([
      Job.find(query)
        .populate(
          "company",
          "name logoUrl brandColor industry location website careersUrl isActive"
        )
        .sort({ createdAt: -1 })
        .lean(),
      Application.find({ student: req.user._id }).lean(),
    ]);

    const appByJob = new Map(
      applications.map((a) => [String(a.job), a.status])
    );

    let result = jobs
      .filter((job) => !job.company || job.company.isActive !== false)
      .map((job) => {
        const evalRes = evaluateRoleEligibility(req.user, job);
        const appStatus = appByJob.get(String(job._id)) || null;
        return {
          ...job,
          ...evalRes,
          hasApplied: Boolean(appStatus),
          applicationStatus: appStatus,
        };
      });

    if (industry && industry !== "All") {
      result = result.filter((j) => j.company?.industry === industry);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter((j) =>
        `${j.title} ${j.department} ${j.company?.name || ""} ${
          (j.requiredSkills || []).join(" ")
        }`
          .toLowerCase()
          .includes(q)
      );
    }
    if (degree.trim()) {
      const d = degree.trim().toLowerCase();
      result = result.filter(
        (j) =>
          (j.acceptedDegrees || []).length === 0 ||
          j.acceptedDegrees.some((deg) => deg.toLowerCase().includes(d))
      );
    }
    if (eligibility && eligibility !== "All") {
      result = result.filter((j) => j.eligibilityStatus === eligibility);
    }

    res.status(200).json({ opportunities: result });
  } catch (error) {
    console.error("List verified opportunities error:", error.message);
    res.status(500).json({ message: "Failed to load opportunities." });
  }
};

/**
 * GET /api/v1/opportunities/:id
 */
const getVerifiedOpportunityById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Opportunity not found." });
    }

    const job = await Job.findOne({
      _id: req.params.id,
      isActive: true,
      isPublished: true,
    })
      .populate("company", "name logoUrl brandColor industry location website careersUrl")
      .lean();

    if (!job) {
      return res.status(404).json({ message: "Opportunity not found." });
    }

    const existingApp = await Application.findOne({
      student: req.user._id,
      job: job._id,
    }).lean();

    res.status(200).json({
      opportunity: {
        ...job,
        ...evaluateRoleEligibility(req.user, job),
        hasApplied: Boolean(existingApp),
        applicationStatus: existingApp?.status || null,
      },
    });
  } catch (error) {
    console.error("Get opportunity by id error:", error.message);
    res.status(500).json({ message: "Failed to load opportunity." });
  }
};

module.exports = {
  INDUSTRIES,
  getCompanyIndustries,
  listCompanies,
  getCompanyProfile,
  registerCompanyInterest,
  getMyInterests,
  getInterestById,
  updateOwnInterest,
  withdrawOwnInterest,
  listVerifiedOpportunities,
  getVerifiedOpportunityById,
};
