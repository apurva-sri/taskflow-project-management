import express from "express";
import { authenticate, authorizeRoles } from "../middleware/auth.middleware.js";
import { getUsers, createManager } from "../controllers/user.controller.js";

const router = express.Router();

router.get("/", authenticate, authorizeRoles("MANAGER"), getUsers);
router.post("/managers", authenticate, authorizeRoles("MANAGER"), createManager);

export default router;
