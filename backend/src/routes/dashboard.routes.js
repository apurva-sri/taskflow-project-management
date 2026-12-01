import express from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { dashboardController } from "../controllers/dashboard.controller.js";

const router = express.Router();

router.get("/", authenticate, dashboardController);

export default router;
