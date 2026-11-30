import { taskListSchema } from "../validators/task-list.validator.js";
import { listTasks } from "../services/task-list.service.js";

export const listTasksController = async (req, res) => {
  const parsed = taskListSchema.safeParse(req.query);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid task filters",
      errors: parsed.error.issues,
    });
  }

  try {
    const result = await listTasks(parsed.data, req.user);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Task listing error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch tasks",
    });
  }
};
