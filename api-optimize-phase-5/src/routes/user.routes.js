import express from "express";

import {
  createUser,
  getActiveUsers,
  getRestoreBin,
  softDeleteUser,
  restoreUser,
  scanUsers
} from "../controllers/user.controller.js";

const router = express.Router();

router.post("/", createUser);

router.get("/", getActiveUsers);

router.get("/scan", scanUsers);

router.get("/restore-bin", getRestoreBin);

router.patch("/:id/soft-delete", softDeleteUser);

router.patch("/:id/restore", restoreUser);

export default router;