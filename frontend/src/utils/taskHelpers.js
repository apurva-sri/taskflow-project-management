export const STATUS_OPTIONS = [
  "BACKLOG",
  "IN_PROGRESS",
  "IN_REVIEW",
  "DONE",
  "BLOCKED",
];

export const PRIORITY_OPTIONS = ["LOW", "MEDIUM", "HIGH", "URGENT"];

export const STATUS_LABELS = {
  BACKLOG: "Backlog",
  IN_PROGRESS: "In Progress",
  IN_REVIEW: "In Review",
  DONE: "Done",
  BLOCKED: "Blocked",
};

export const STATUS_STYLES = {
  BACKLOG: "border-neutral-200 bg-neutral-50 text-neutral-700",
  IN_PROGRESS: "border-blue-200 bg-blue-50 text-blue-700",
  IN_REVIEW: "border-amber-200 bg-amber-50 text-amber-800",
  DONE: "border-emerald-200 bg-emerald-50 text-emerald-700",
  BLOCKED: "border-red-200 bg-red-50 text-red-700",
};

export const PRIORITY_LABELS = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};

export const PRIORITY_STYLES = {
  LOW: "border-neutral-200 bg-neutral-50 text-neutral-600",
  MEDIUM: "border-neutral-300 bg-white text-neutral-800",
  HIGH: "border-amber-200 bg-amber-50 text-amber-800",
  URGENT: "border-red-200 bg-red-50 text-red-700",
};

const STANDARD_TRANSITIONS = {
  BACKLOG: ["IN_PROGRESS"],
  IN_PROGRESS: ["IN_REVIEW", "BLOCKED"],
  IN_REVIEW: ["DONE", "IN_PROGRESS", "BLOCKED"],
  DONE: ["IN_PROGRESS"],
};

export const getAvailableStatusTransitions = (task) => {
  if (!task) return [];

  if (task.status === "BLOCKED") {
    return task.blockedFromStatus ? [task.blockedFromStatus] : [];
  }

  return STANDARD_TRANSITIONS[task.status] ?? [];
};

export const isTaskOverdue = (task) => {
  if (!task?.dueDate || task.status === "DONE") return false;
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  return new Date(task.dueDate) < startOfToday;
};

export const formatDate = (dateValue) => {
  if (!dateValue) return "No due date";
  return new Date(dateValue).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const formatDateTime = (dateValue) => {
  if (!dateValue) return "";
  return new Date(dateValue).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const toDateInputValue = (isoString) => {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const toIsoDueDate = (dateString) => {
  if (!dateString) return null;
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day, 23, 59, 59, 0).toISOString();
};

const ERROR_CODE_MESSAGES = {
  PROJECT_NOT_FOUND: "Project not found.",
  TASK_NOT_FOUND: "Task not found.",
  STATUS_UNCHANGED: "Task is already in that status.",
  INVALID_BLOCK_TRANSITION: "Only tasks In Progress or In Review can be blocked.",
  INVALID_UNBLOCK_TRANSITION: "Unblock this task to restore its previous status.",
  INVALID_UNBLOCK_STATE: "Task cannot be unblocked because no prior status was recorded.",
  INVALID_STATUS_TRANSITION: "That status transition is not allowed.",
  TASK_HAS_UNFINISHED_BLOCKERS:
    "Cannot mark Done while blocking tasks are still unfinished.",
  ASSIGNEES_MUST_BE_PROJECT_MEMBERS:
    "All assignees must be members of this project.",
  SELF_DEPENDENCY: "A task cannot depend on itself.",
  CROSS_PROJECT_DEPENDENCY: "Dependencies must belong to the same project.",
  DEPENDENCY_CYCLE: "Adding this dependency would create a circular cycle.",
  FORBIDDEN: "You do not have permission to perform this action.",
};

export const getApiErrorMessage = (err, fallback = "Something went wrong.") => {
  const data = err?.response?.data;
  if (data?.message) {
    return ERROR_CODE_MESSAGES[data.message] ?? data.message;
  }
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    return data.errors[0].message || fallback;
  }
  return fallback;
};
