import { bulkTaskSchema } from "../validators/bulk-task.validator.js";
import { bulkUpdateTasks } from "../services/bulk-task.service.js";

export const bulkUpdateController = async (req, res) => {
  const parsed = bulkTaskSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      errors: parsed.error.issues,
    });
  }

  try {
    const result = await bulkUpdateTasks(
      parsed.data.taskIds,
      parsed.data.action,
      req.user,
    );

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Bulk operation failed",
    });
  }
};
