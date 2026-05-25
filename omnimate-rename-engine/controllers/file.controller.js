import File from "../models/file.model.js";
import { buildPreview, executeRename, getTemplates } from "../services/rename.service.js";

export const uploadFiles = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: "No files uploaded" });
    }

    const files = await Promise.all(
      req.files.map((file) =>
        File.create({
          originalName: file.originalname,
          storedName: file.filename,
          currentName: file.filename,
          filePath: file.path,
          mimeType: file.mimetype,
          size: file.size,
        })
      )
    );

    res.status(201).json({
      success: true,
      message: "Files uploaded successfully",
      data: files,
    });
  } catch (error) {
    next(error);
  }
};

export const previewRename = async (req, res, next) => {
  try {
    const { fileIds, category, topic } = req.body;
    const preview = await buildPreview({ fileIds, category, topic });

    res.status(200).json({
      success: true,
      message: "Preview generated successfully",
      data: preview,
    });
  } catch (error) {
    next(error);
  }
};

export const confirmRename = async (req, res, next) => {
  try {
    const { fileIds, category, topic } = req.body;
    const renamedFiles = await executeRename({ fileIds, category, topic });

    res.status(200).json({
      success: true,
      message: "Files renamed successfully",
      data: renamedFiles,
    });
  } catch (error) {
    next(error);
  }
};

export const listFiles = async (req, res, next) => {
  try {
    const files = await File.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: files.length,
      data: files,
    });
  } catch (error) {
    next(error);
  }
};

export const listTemplates = async (req, res) => {
  res.status(200).json({
    success: true,
    data: getTemplates(),
  });
};
