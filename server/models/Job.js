const mongoose = require("mongoose");

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
      index: true,
    },
    department: {
      type: String,
      trim: true,
      default: "",
    },
    type: {
      type: String,
      enum: ["Internship", "Full-time", "Part-time"],
      default: "Full-time",
    },
    location: {
      type: String,
      required: true,
      trim: true,
    },
    ctcOrStipend: {
      type: String,
      trim: true,
      default: "",
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    responsibilities: {
      type: [String],
      default: [],
    },
    requiredSkills: {
      type: [String],
      default: [],
    },
    acceptedDegrees: {
      type: [String],
      default: [],
    },
    acceptedStreams: {
      type: [String],
      default: [],
    },
    specializations: {
      type: [String],
      default: [],
    },
    educationLevel: {
      type: String,
      trim: true,
      default: "Any",
    },
    minAcademicYear: {
      type: String,
      trim: true,
      default: "",
    },
    minCgpa: {
      type: Number,
      default: 0,
      min: 0,
      max: 10,
    },
    eligibleBranches: {
      type: [String],
      default: [],
    },
    passingYears: {
      type: [String],
      default: [],
    },
    experienceRequired: {
      type: String,
      trim: true,
      default: "Fresher / Entry-Level",
    },
    additionalCriteria: {
      type: String,
      trim: true,
      default: "",
    },
    driveTitle: {
      type: String,
      trim: true,
      default: "",
    },
    driveDate: {
      type: Date,
      default: null,
    },
    applicationOpenDate: {
      type: Date,
      default: Date.now,
    },
    deadline: {
      type: Date,
      default: null,
    },
    officialApplyUrl: {
      type: String,
      trim: true,
      default: "",
    },
    publishedAt: {
      type: Date,
      default: Date.now,
    },
    lastVerifiedAt: {
      type: String,
      trim: true,
      default: "",
    },
    isPublished: {
      type: Boolean,
      default: true,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Job", jobSchema);
