import express from "express";
import {
  confirmRename,
  listFiles,
  listTemplates,
  previewRename,
  uploadFiles,
} from "../controllers/file.controller.js";
import { upload } from "../middlewares/upload.middleware.js";

const router = express.Router();

router.get("/templates", listTemplates);
router.get("/", listFiles);
router.post("/upload", upload.array("files", 20), uploadFiles);
router.post("/preview", previewRename);
router.post("/rename", confirmRename);

export default router;
