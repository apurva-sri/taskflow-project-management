import express from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import {
  createComment,
  getComments,
} from "../controllers/comment.controller.js";

const router = express.Router();

router.use(authenticate);

router.get("/tasks/:taskId/comments", getComments);
router.post("/tasks/:taskId/comments", createComment);

export default router;
