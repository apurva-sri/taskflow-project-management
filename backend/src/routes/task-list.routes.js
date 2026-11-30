import express from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { listTasksController } from "../controllers/task-list.controller.js";

const router = express.Router();

router.get("/tasks", authenticate, listTasksController);

export default router;
