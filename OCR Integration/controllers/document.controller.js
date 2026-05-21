const Document = require("../models/Document");
const { extractTextFromImage, } = require("../services/ocr.service");

const uploadDocument = async (req, res) => {
  try {
    const file = req.file;

    if (!file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded",
      });
    }

    const extractedText = await extractTextFromImage(file.path);



    const document = await Document.create({
      filename: file.originalname,
      filePath: file.path,
      extractedText,
    });

    res.status(201).json({
      success: true,
      message: "Document uploaded and OCR completed successfully",
      data: document,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "OCR processing failed",
      error: error.message,
    });
  }
};

const searchDocuments = async (req, res) => {
  try {
    const { q } = req.query;

    if (!q) {
      return res.status(400).json({
        success: false,
        message: "Search query is required",
      });
    }

    const documents = await Document.find(
      { $text: { $search: q } },
      { score: { $meta: "textScore" } }
    ).sort({ score: { $meta: "textScore" } });

    res.status(200).json({
      success: true,
      count: documents.length,
      data: documents,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Search failed",
      error: error.message,
    });
  }
};

const getAllDocuments = async (req, res) => {
  try {
    const documents = await Document.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: documents.length,
      data: documents,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch documents",
      error: error.message,
    });
  }
};

module.exports = {
  uploadDocument,
  searchDocuments,
  getAllDocuments,
};