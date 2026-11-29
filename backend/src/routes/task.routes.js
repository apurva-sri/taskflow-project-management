import express from "express";
import { authenticate, authorizeRoles } from "../middleware/auth.middleware.js";
import {
  createTask,
  getProjectTasks,
  getTask,
  updateTask,
  changeTaskStatus,
  assignUsers,
  addDependency,
  removeDependency,
  deleteTask,
} from "../controllers/task.controller.js";

const router = express.Router();


router.use(authenticate);

// Project-scoped
router.post("/projects/:projectId/tasks", createTask);
router.get("/projects/:projectId/tasks", getProjectTasks);

// Task-scoped
router.get("/tasks/:taskId", getTask);
router.put("/tasks/:taskId", updateTask);
router.patch("/tasks/:taskId/status", changeTaskStatus);
router.put("/tasks/:taskId/assignees", assignUsers);

router.post("/tasks/:taskId/dependencies", addDependency);
router.delete("/tasks/:taskId/dependencies/:blockedByTaskId", removeDependency);

// Manager-only deletion
router.delete("/tasks/:taskId", authorizeRoles("MANAGER"), deleteTask);

export default router;
