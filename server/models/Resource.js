const mongoose = require("mongoose");

const sectionSchema = new mongoose.Schema(
  {
    heading: { type: String, trim: true, default: "" },
    body: { type: String, trim: true, default: "" },
    code: { type: String, default: "" },
    language: { type: String, trim: true, default: "" },
    callout: { type: String, trim: true, default: "" },
    table: {
      headers: { type: [String], default: [] },
      rows: { type: [[String]], default: [] },
    },
  },
  { _id: false }
);

const definitionSchema = new mongoose.Schema(
  {
    term: { type: String, trim: true, required: true },
    definition: { type: String, trim: true, required: true },
  },
  { _id: false }
);

const exampleSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, default: "" },
    difficulty: { type: String, trim: true, default: "" },
    constraints: { type: String, trim: true, default: "" },
    input: { type: String, trim: true, default: "" },
    output: { type: String, trim: true, default: "" },
    explanation: { type: String, trim: true, default: "" },
    approach: { type: String, trim: true, default: "" },
    code: { type: String, default: "" },
    language: { type: String, trim: true, default: "" },
    timeComplexity: { type: String, trim: true, default: "" },
    spaceComplexity: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const qaSchema = new mongoose.Schema(
  {
    question: { type: String, trim: true, required: true },
    answer: { type: String, trim: true, default: "" },
    level: {
      type: String,
      enum: ["Basic", "Intermediate", "Advanced", "Scenario-based"],
      default: "Basic",
    },
    intent: { type: String, trim: true, default: "" },
    structure: { type: String, trim: true, default: "" },
    personalizationTips: { type: String, trim: true, default: "" },
    mistakesToAvoid: { type: [String], default: [] },
  },
  { _id: false }
);

const resourceSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    summary: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    category: {
      type: String,
      trim: true,
      default: "interview",
      index: true,
    },
    subcategory: {
      type: String,
      trim: true,
      default: "",
    },
    moduleName: {
      type: String,
      trim: true,
      default: "",
    },
    topic: {
      type: String,
      trim: true,
      default: "",
    },
    difficulty: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced"],
      default: "Beginner",
    },
    resourceType: {
      type: String,
      enum: [
        "lesson",
        "guide",
        "coding-problem",
        "question-bank",
        "company-guide",
        "gd-topic",
        "experience",
        "quiz",
        "document",
      ],
      default: "lesson",
    },
    content: {
      overview: { type: String, trim: true, default: "" },
      sections: { type: [sectionSchema], default: [] },
      definitions: { type: [definitionSchema], default: [] },
      examples: { type: [exampleSchema], default: [] },
      revisionNotes: { type: [String], default: [] },
      interviewQuestions: { type: [qaSchema], default: [] },
      checklist: { type: [String], default: [] },
      companyMeta: {
        overview: { type: String, trim: true, default: "" },
        recruitmentProcess: { type: [String], default: [] },
        assessmentStages: { type: [String], default: [] },
        technicalTopics: { type: [String], default: [] },
        aptitudeTopics: { type: [String], default: [] },
        hrQuestions: { type: [String], default: [] },
        codingRecommendations: { type: [String], default: [] },
        lastVerifiedAt: { type: String, trim: true, default: "" },
        disclaimer: { type: String, trim: true, default: "" },
      },
    },
    learningObjectives: {
      type: [String],
      default: [],
    },
    estimatedDuration: {
      type: Number,
      default: 15,
      min: 1,
    },
    link: {
      type: String,
      trim: true,
      default: "",
    },
    externalUrl: {
      type: String,
      trim: true,
      default: "",
    },
    attachment: {
      fileName: { type: String, trim: true, default: "" },
      url: { type: String, trim: true, default: "" },
      fileType: { type: String, trim: true, default: "" },
    },
    tags: {
      type: [String],
      default: [],
    },
    companyName: {
      type: String,
      trim: true,
      default: "",
    },
    authorName: {
      type: String,
      trim: true,
      default: "",
    },
    order: {
      type: Number,
      default: 0,
    },
    isPublished: {
      type: Boolean,
      default: true,
      index: true,
    },
    visibility: {
      type: String,
      enum: ["published", "draft", "archived"],
      default: "published",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

resourceSchema.index({
  title: "text",
  summary: "text",
  description: "text",
  topic: "text",
  moduleName: "text",
  tags: "text",
});

module.exports = mongoose.model("Resource", resourceSchema);
