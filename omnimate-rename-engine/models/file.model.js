import mongoose from "mongoose";

const fileSchema = new mongoose.Schema(
  {
    originalName: {
      type: String,
      required: true,
      trim: true,
    },
    storedName: {
      type: String,
      required: true,
      trim: true,
    },
    currentName: {
      type: String,
      required: true,
      trim: true,
    },
    filePath: {
      type: String,
      required: true,
    },
    mimeType: String,
    size: Number,
    category: {
      type: String,
      enum: ["photos", "receipts", "downloads", null],
      default: null,
    },
    renamed: {
      type: Boolean,
      default: false,
    },
    previewed: {
      type: Boolean,
      default: false,
    },
    renameHistory: [
      {
        before: String,
        after: String,
        category: String,
        renamedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  { timestamps: true }
);

const File = mongoose.model("File", fileSchema);

export default File;
