const mongoose = require("mongoose");

const documentSchema = new mongoose.Schema(
  {
    filename: {
      type: String,
      required: true,
    },
    filePath: {
      type: String,
      required: true,
    },
    extractedText: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

// MongoDB text search index
documentSchema.index({
  filename: "text",
  extractedText: "text",
});

module.exports = mongoose.model("Document", documentSchema);