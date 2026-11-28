import express from "express";

import {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  archiveProject,
  restoreProject,
} from "../controllers/project.controller.js";

import {
  addMember,
  removeMember,
} from "../controllers/project-member.controller.js";

import { authenticate, authorizeRoles } from "../middleware/auth.middleware.js";

const router = express.Router();

// Project creation
router.post("/", authenticate, authorizeRoles("MANAGER"), createProject);

// Project listing
router.get("/", authenticate, getProjects);

// Single project access
router.get("/:id", authenticate, getProjectById);

// Project updates
router.put("/:id", authenticate, authorizeRoles("MANAGER"), updateProject);

// Archive and restore
router.patch(
  "/:id/archive",
  authenticate,
  authorizeRoles("MANAGER"),
  archiveProject,
);

router.patch(
  "/:id/restore",
  authenticate,
  authorizeRoles("MANAGER"),
  restoreProject,
);

// Project membership management
router.post("/:id/members", authenticate, authorizeRoles("MANAGER"), addMember);

router.delete(
  "/:id/members/:userId",
  authenticate,
  authorizeRoles("MANAGER"),
  removeMember,
);

export default router;
