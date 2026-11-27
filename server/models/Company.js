const mongoose = require("mongoose");

const companySchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    logoUrl: {
      type: String,
      trim: true,
      default: "",
    },
    brandColor: {
      type: String,
      trim: true,
      default: "#285B60",
    },
    industry: {
      type: String,
      trim: true,
      default: "IT & Technology",
      index: true,
    },
    headquarters: {
      type: String,
      trim: true,
      default: "",
    },
    location: {
      type: String,
      trim: true,
      default: "",
    },
    website: {
      type: String,
      trim: true,
      default: "",
    },
    careersUrl: {
      type: String,
      trim: true,
      default: "",
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    careerAreas: {
      type: [String],
      default: [],
    },
    relevantBackgrounds: {
      type: [String],
      default: [],
    },
    entryLevelRoles: {
      type: [String],
      default: [],
    },
    recommendedSkills: {
      type: [String],
      default: [],
    },
    internshipInfo: {
      type: String,
      trim: true,
      default: "",
    },
    featured: {
      type: Boolean,
      default: false,
    },
    lastVerifiedAt: {
      type: String,
      trim: true,
      default: "",
    },
    packageRange: {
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

module.exports = mongoose.model("Company", companySchema);
