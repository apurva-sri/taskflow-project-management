import express from "express";
import { createProject } from "../controllers/project.controller.js";
import { authenticate, authorizeRoles } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/", authenticate, authorizeRoles("MANAGER"), createProject);

export default router;
