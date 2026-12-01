import express from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { historyController } from "../controllers/history.controller.js";

const router = express.Router();

router.get("/tasks/:taskId/history", authenticate, historyController);

export default router;
