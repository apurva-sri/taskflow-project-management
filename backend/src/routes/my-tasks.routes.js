import express from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { myTasksController } from "../controllers/my-tasks.controller.js";

const router = express.Router();

router.get("/my-tasks", authenticate, myTasksController);

export default router;
