const mongoose = require("mongoose");

const INTEREST_STATUSES = [
  "Interest Registered",
  "Under Review",
  "Opportunity Available",
  "Application Open",
  "Application Submitted",
  "Closed",
  "Withdrawn",
];

const companyInterestSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
      index: true,
    },
    studentName: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    rollNumber: {
      type: String,
      trim: true,
      default: "",
    },
    collegeName: {
      type: String,
      trim: true,
      default: "",
    },
    degreeProgram: {
      type: String,
      required: true,
      trim: true,
    },
    academicStream: {
      type: String,
      trim: true,
      default: "",
    },
    specialization: {
      type: String,
      trim: true,
      default: "",
    },
    currentSemesterYear: {
      type: String,
      trim: true,
      default: "",
    },
    graduationYear: {
      type: String,
      trim: true,
      default: "",
    },
    cgpaOrPercentage: {
      type: String,
      trim: true,
      default: "",
    },
    preferredIndustries: {
      type: [String],
      default: [],
    },
    preferredRoles: {
      type: [String],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "Select at least one career interest or role.",
      },
    },
    preferredLocation: {
      type: String,
      trim: true,
      default: "",
    },
    preferredEmploymentType: {
      type: String,
      enum: ["Full-time", "Internship", "Part-time", "Internship or Full-time"],
      default: "Internship or Full-time",
    },
    skills: {
      type: [String],
      default: [],
    },
    interestStatement: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: INTEREST_STATUSES,
      default: "Interest Registered",
      index: true,
    },
    latestUpdate: {
      type: String,
      trim: true,
      default:
        "Your interest has been registered. You will be able to apply when a relevant opportunity becomes available.",
    },
    adminRemarks: {
      type: String,
      trim: true,
      default: "",
    },
    approvedForAdditionalRegistration: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

companyInterestSchema.statics.INTEREST_STATUSES = INTEREST_STATUSES;

module.exports = mongoose.model("CompanyInterest", companyInterestSchema);
