import express from "express";
import cors from "cors";
import "dotenv/config";

import prisma from "./config/prisma.js";

import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import projectRoutes from "./routes/project.routes.js";
import taskRoutes from "./routes/task.routes.js";
import taskListRoutes from "./routes/task-list.routes.js";
import myTasksRoutes from "./routes/my-tasks.routes.js";
import bulkTaskRoutes from "./routes/bulk-task.routes.js";
import taskExportRoutes from "./routes/task-export.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import historyRoutes from "./routes/history.routes.js";
import commentRoutes from "./routes/comment.routes.js";
import alertRoutes from "./routes/alert.routes.js";
import { apiRateLimiter } from "./middleware/rateLimit.middleware.js";
import { requestLogger } from "./middleware/logger.middleware.js";

const PORT = process.env.PORT || 5000;
const app = express();

app.set("trust proxy", 1);

const allowedOrigins = (
  process.env.CORS_ORIGIN || "http://localhost:5173"
)
  .split(",")
  .map((origin) =>
    origin.trim().replace(/^["']|["']$/g, "").replace(/\/+$/, ""),
  )
  .filter(Boolean);

const isAllowedOrigin = (origin) => {
  if (!origin) return true;
  if (allowedOrigins.includes(origin)) return true;
  return origin.startsWith("https://taskflow") && origin.endsWith(".vercel.app");
};

app.use(
  cors({
    origin: (origin, callback) => {
      if (isAllowedOrigin(origin)) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    credentials: true,
  }),
);
app.use(express.json());
app.use(requestLogger);
app.use("/api", apiRateLimiter);

app.get("/api/health", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      success: true,
      message: "TaskFlow API is running",
      database: "connected",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "API is running, but database connection failed",
      database: "disconnected",
    });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api", taskListRoutes);
app.use("/api", myTasksRoutes);
app.use("/api", bulkTaskRoutes);
app.use("/api", taskExportRoutes);
app.use("/api", taskRoutes);
app.use("/api", historyRoutes);
app.use("/api", commentRoutes);
app.use("/api", alertRoutes);


app.listen(PORT, () => {
  console.log(`TaskFlow server running on port ${PORT}`);
});
