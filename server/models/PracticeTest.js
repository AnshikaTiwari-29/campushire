const mongoose = require("mongoose");

const questionSchema = new mongoose.Schema(
  {
    prompt: { type: String, required: true, trim: true },
    options: {
      type: [String],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 2,
        message: "Each question must have at least 2 options.",
      },
    },
    correctIndex: { type: Number, required: true, min: 0 },
    explanation: { type: String, trim: true, default: "" },
    topic: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const practiceTestSchema = new mongoose.Schema(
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
    description: {
      type: String,
      trim: true,
      default: "",
    },
    category: {
      type: String,
      enum: [
        "technical-mcq",
        "aptitude",
        "logical",
        "programming",
        "hr-practice",
        "mixed",
      ],
      default: "mixed",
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
    timeLimitMinutes: {
      type: Number,
      default: 15,
      min: 1,
      max: 180,
    },
    questions: {
      type: [questionSchema],
      default: [],
    },
    isPublished: {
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

module.exports = mongoose.model("PracticeTest", practiceTestSchema);
