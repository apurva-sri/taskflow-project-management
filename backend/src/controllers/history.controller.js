import { getTaskHistory } from "../services/history.service.js";

export const historyController = async (req, res) => {
  try {
    const history = await getTaskHistory(req.params.taskId, req.user);

    return res.status(200).json({
      success: true,
      count: history.length,
      history,
    });
  } catch (error) {
    if (error.message === "TASK_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch task history",
    });
  }
};
