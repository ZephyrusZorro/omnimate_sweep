const express = require("express");
const multer = require("multer");
const {
  uploadDocument,
  searchDocuments,
  getAllDocuments,
} = require("../controllers/document.controller");

const router = express.Router();

const upload = multer({
  dest: "uploads/",
});

router.post("/upload", upload.single("document"), uploadDocument);

router.get("/search", searchDocuments);

router.get("/", getAllDocuments);

module.exports = router;