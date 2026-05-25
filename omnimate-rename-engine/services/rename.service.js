import fs from "fs";
import path from "path";
import File from "../models/file.model.js";
import { formatDate } from "../utils/date.util.js";
import { getExtension, makeSequence, sanitizeName } from "../utils/fileName.util.js";

const allowedCategories = ["photos", "receipts", "downloads"];

export const getTemplates = () => {
  return [
    {
      key: "photos",
      title: "Photos",
      description: "Renames images using current date and sequence number.",
      example: "Photo_2026-05-23_001.jpg",
    },
    {
      key: "receipts",
      title: "Receipts",
      description: "Renames bills/receipts using current date and sequence number.",
      example: "Receipt_2026-05-23_001.pdf",
    },
    {
      key: "downloads",
      title: "Downloads",
      description: "Renames generic downloaded files using topic and sequence number.",
      example: "Download_General_001.pdf",
    },
  ];
};

export const generateNewName = (file, category, sequenceNumber, topic = "General") => {
  if (!allowedCategories.includes(category)) {
    throw new Error("Invalid category selected");
  }

  const ext = getExtension(file.currentName || file.originalName);
  const sequence = makeSequence(sequenceNumber);
  const today = formatDate();
  const cleanTopic = sanitizeName(topic || "General");

  if (category === "photos") {
    return `Photo_${today}_${sequence}${ext}`;
  }

  if (category === "receipts") {
    return `Receipt_${today}_${sequence}${ext}`;
  }

  return `Download_${cleanTopic}_${sequence}${ext}`;
};

export const validateRenameRequest = async (fileIds, category) => {
  if (!Array.isArray(fileIds) || fileIds.length === 0) {
    throw new Error("Please upload/select files first");
  }

  if (!allowedCategories.includes(category)) {
    throw new Error("Please select a valid category");
  }

  const files = await File.find({ _id: { $in: fileIds } });

  if (files.length !== fileIds.length) {
    throw new Error("Some files were not found in database");
  }

  return files;
};

export const buildPreview = async ({ fileIds, category, topic }) => {
  const files = await validateRenameRequest(fileIds, category);

  const existingCount = await File.countDocuments({
    category: category,
    renamed: true
  });

  const preview = files.map((file, index) => {
    const currentSequence = existingCount + index;
    const after = generateNewName(file, category, currentSequence, topic);

    return {
      fileId: file._id,
      before: file.currentName,
      originalName: file.originalName,
      after,
      status: "ready",
    };
  });

  const afterNames = preview.map((item) => item.after);
  const seen = new Set();
  const hasDuplicates = afterNames.some((name) => {
    if (seen.has(name)) return true;
    seen.add(name);
    return false;
  });

  if (hasDuplicates) {
    throw new Error("Duplicate filename generated. Please try again.");
  }

  await File.updateMany({ _id: { $in: files.map((f) => f._id) } }, { previewed: true });

  return preview;
};

export const executeRename = async ({ fileIds, category, topic }) => {
  const files = await validateRenameRequest(fileIds, category);

  const notPreviewed = files.filter((f) => !f.previewed);
  if (notPreviewed.length > 0) {
    throw new Error("Please generate a preview before confirming the rename.");
  }

  const existingCount = await File.countDocuments({
    category: category,
    renamed: true
  });

  const results = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];

    const currentSequence = existingCount + i;
    const newName = generateNewName(file, category, currentSequence, topic);

    const oldPath = path.resolve("uploads", file.currentName);
    const newPath = path.resolve("uploads", newName);

    if (!fs.existsSync(oldPath)) {
      throw new Error(`File not found on server: ${file.currentName}`);
    }

    if (fs.existsSync(newPath)) {
      throw new Error(`A file with this name already exists: ${newName}`);
    }

    try {
      fs.renameSync(oldPath, newPath);
    } catch (err) {
      throw new Error(`Failed to rename file "${file.currentName}": ${err.message}`);
    }

    const beforeName = file.currentName;

    file.currentName = newName;
    file.filePath = `uploads/${newName}`;
    file.category = category;
    file.renamed = true;
    file.renameHistory.push({
      before: beforeName,
      after: newName,
      category,
    });

    await file.save();

    results.push({
      fileId: file._id,
      before: beforeName,
      after: newName,
      url: `/uploads/${newName}`,
    });
  }

  return results;
};