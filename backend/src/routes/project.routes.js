import express from "express";

import {
  createProject,
  getProjects,
} from "../controllers/project.controller.js";

import {
  addMember,
  removeMember,
} from "../controllers/project-member.controller.js";

import { authenticate, authorizeRoles } from "../middleware/auth.middleware.js";

const router = express.Router();

// Project operations
router.post("/", authenticate, authorizeRoles("MANAGER"), createProject);
router.get("/", authenticate, getProjects);

// Membership management
router.post("/:id/members", authenticate, authorizeRoles("MANAGER"), addMember);

router.delete(
  "/:id/members/:userId",
  authenticate,
  authorizeRoles("MANAGER"),
  removeMember,
);

export default router;
