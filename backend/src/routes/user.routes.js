import express from "express";
import { authenticate, authorizeRoles } from "../middleware/auth.middleware.js";
import { getUsers } from "../controllers/user.controller.js";

const router = express.Router();

router.get("/", authenticate, authorizeRoles("MANAGER"), getUsers);

export default router;
