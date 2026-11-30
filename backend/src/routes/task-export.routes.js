import express from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { exportTasksCSV } from "../controllers/task-export.controller.js";

const router = express.Router();

router.get("/tasks/export", authenticate, exportTasksCSV);

export default router;
