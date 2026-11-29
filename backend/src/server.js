import express from "express";
import cors from "cors";
import "dotenv/config";

import prisma from "./config/prisma.js";

import authRoutes from "./routes/auth.routes.js";
import projectRoutes from "./routes/project.routes.js";
import taskRoutes from "./routes/task.routes.js";


const PORT = process.env.PORT || 5000;
const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api", taskRoutes);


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


app.listen(PORT, () => {
  console.log(`TaskFlow server running on port ${PORT}`);
});
