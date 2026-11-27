const mongoose = require("mongoose");

const bookmarkSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    resource: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Resource",
      required: true,
    },
  },
  { timestamps: true }
);

bookmarkSchema.index({ student: 1, resource: 1 }, { unique: true });

module.exports = mongoose.model("Bookmark", bookmarkSchema);
