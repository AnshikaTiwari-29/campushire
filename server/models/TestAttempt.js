const mongoose = require("mongoose");

const attemptResultSchema = new mongoose.Schema(
  {
    questionIndex: { type: Number, required: true },
    prompt: { type: String, required: true },
    options: { type: [String], default: [] },
    selectedIndex: { type: Number, default: -1 },
    correctIndex: { type: Number, required: true },
    isCorrect: { type: Boolean, required: true },
    explanation: { type: String, default: "" },
  },
  { _id: false }
);

const testAttemptSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    test: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PracticeTest",
      required: true,
      index: true,
    },
    score: { type: Number, required: true, min: 0 },
    totalQuestions: { type: Number, required: true, min: 1 },
    percentage: { type: Number, required: true, min: 0, max: 100 },
    timeSpentSeconds: { type: Number, default: 0, min: 0 },
    results: { type: [attemptResultSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model("TestAttempt", testAttemptSchema);
