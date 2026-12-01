import express from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import {
  getAlertsController,
  dismissAlertController,
} from "../controllers/alert.controller.js";

const router = express.Router();

router.use(authenticate);

router.get("/alerts", getAlertsController);
router.patch("/alerts/:taskId/dismiss", dismissAlertController);

export default router;
