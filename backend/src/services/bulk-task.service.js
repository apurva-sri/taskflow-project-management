import { changeTaskStatus, assignUsers, updateTask } from "./task.service.js";
import { getTaskErrorMessage } from "../utils/taskErrors.js";

export async function bulkUpdateTasks(taskIds, action, user) {
  const uniqueIds = [...new Set(taskIds)];

  const results = await Promise.all(
    uniqueIds.map(async (taskId) => {
      try {
        let result;

        switch (action.type) {
          case "STATUS":
            result = await changeTaskStatus(taskId, action.value, user);
            break;

          case "ASSIGNEES":
            result = await assignUsers(taskId, action.value, user);
            break;

          case "DUE_DATE":
            result = await updateTask(taskId, { dueDate: action.value }, user);
            break;

          default:
            throw new Error("INVALID_ACTION");
        }

        return {
          taskId,
          success: true,
          result,
        };
      } catch (error) {
        return {
          taskId,
          success: false,
          reason: getTaskErrorMessage(error.message),
        };
      }
    }),
  );

  return {
    results,
    succeeded: results.filter((r) => r.success).length,
    failed: results.filter((r) => !r.success).length,
  };
}
