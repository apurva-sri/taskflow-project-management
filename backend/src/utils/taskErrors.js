export const TASK_ERROR_MESSAGES = {
  PROJECT_NOT_FOUND: "Project not found or you do not have access to it.",
  TASK_NOT_FOUND: "Task not found.",
  STATUS_UNCHANGED: "Task is already in that status.",
  INVALID_BLOCK_TRANSITION:
    "A task can only be marked Blocked from In Progress or In Review.",
  INVALID_UNBLOCK_TRANSITION:
    "Unblocking must restore the task to the status it was blocked from.",
  INVALID_UNBLOCK_STATE:
    "Task cannot be unblocked because no prior status was recorded.",
  INVALID_STATUS_TRANSITION:
    "That status transition is not allowed by the task workflow.",
  TASK_HAS_UNFINISHED_BLOCKERS:
    "Cannot move task to Done while one or more blocking tasks are unfinished.",
  ASSIGNEES_MUST_BE_PROJECT_MEMBERS:
    "All assigned users must be members of the task's project.",
  SELF_DEPENDENCY: "A task cannot block itself.",
  CROSS_PROJECT_DEPENDENCY:
    "Dependencies must belong to the same project as the task.",
  DEPENDENCY_CYCLE:
    "Adding this dependency would create a circular dependency cycle.",
  FORBIDDEN: "You do not have permission to perform this action.",
};

export const getTaskErrorMessage = (code, fallback = "Operation failed") => {
  return TASK_ERROR_MESSAGES[code] ?? code ?? fallback;
};
