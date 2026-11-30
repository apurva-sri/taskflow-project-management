import { taskListSchema } from "../validators/task-list.validator.js";
import { listMyTasks } from "../services/task-list.service.js";

export const myTasksController = async (req, res) => {
  const parsed = taskListSchema.safeParse(req.query);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      errors: parsed.error.issues,
    });
  }

  try {
    const result = await listMyTasks(parsed.data, req.user);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch my tasks",
    });
  }
};
