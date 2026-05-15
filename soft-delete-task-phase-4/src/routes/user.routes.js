import express from "express";

import {
  createUser,
  getActiveUsers,
  getRestoreBin,
  softDeleteUser,
  restoreUser
} from "../controllers/user.controller.js";

const router = express.Router();

router.post("/", createUser);

router.get("/", getActiveUsers);

router.get("/restorebin", getRestoreBin);

router.patch("/:id/softdelete", softDeleteUser);

router.patch("/:id/restore", restoreUser);

export default router;