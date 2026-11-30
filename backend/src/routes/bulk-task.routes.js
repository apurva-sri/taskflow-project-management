import express from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { bulkUpdateController } from "../controllers/bulk-task.controller.js";

const router = express.Router();

router.post("/tasks/bulk", authenticate, bulkUpdateController);

export default router;
