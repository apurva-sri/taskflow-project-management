import * as taskService from "../services/task.service.js";
import { getTaskErrorMessage } from "../utils/taskErrors.js";
import {
  createTaskSchema,
  updateTaskSchema,
  statusSchema,
  assignmentSchema,
  dependencySchema,
} from "../validators/task.validator.js";

const handleError = (res, error) => {
  const statusMap = {
    PROJECT_NOT_FOUND: 404,
    TASK_NOT_FOUND: 404,
    STATUS_UNCHANGED: 400,
    INVALID_BLOCK_TRANSITION: 400,
    INVALID_UNBLOCK_TRANSITION: 400,
    INVALID_UNBLOCK_STATE: 400,
    INVALID_STATUS_TRANSITION: 400,
    TASK_HAS_UNFINISHED_BLOCKERS: 409,
    ASSIGNEES_MUST_BE_PROJECT_MEMBERS: 400,
    SELF_DEPENDENCY: 400,
    CROSS_PROJECT_DEPENDENCY: 400,
    DEPENDENCY_CYCLE: 409,
    FORBIDDEN: 403,
  };

  const status = statusMap[error.message];

  if (status) {
    return res.status(status).json({
      success: false,
      code: error.message,
      message: getTaskErrorMessage(error.message),
    });
  }

  console.error(error);

  return res.status(500).json({
    success: false,
    message: "Internal server error",
  });
};


// CREATE
export const createTask = async (req, res) => {
  const parsed = createTaskSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      errors: parsed.error.issues,
    });
  }

  try {
    const task = await taskService.createTask(
      req.params.projectId,
      parsed.data,
      req.user,
    );

    return res.status(201).json({
      success: true,
      task,
    });
  } catch (error) {
    return handleError(res, error);
  }
};


// PROJECT TASKS
export const getProjectTasks = async (req, res) => {
  try {
    const tasks = await taskService.getProjectTasks(
      req.params.projectId,
      req.user,
    );

    return res.status(200).json({
      success: true,
      count: tasks.length,
      tasks,
    });
  } catch (error) {
    return handleError(res, error);
  }
};


// GET ONE
export const getTask = async (req, res) => {
  try {
    const task = await taskService.getTask(req.params.taskId, req.user);

    return res.status(200).json({
      success: true,
      task,
    });
  } catch (error) {
    return handleError(res, error);
  }
};


// UPDATE
export const updateTask = async (req, res) => {
  const parsed = updateTaskSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      errors: parsed.error.issues,
    });
  }

  try {
    const task = await taskService.updateTask(
      req.params.taskId,
      parsed.data,
      req.user,
    );

    return res.status(200).json({
      success: true,
      task,
    });
  } catch (error) {
    return handleError(res, error);
  }
};


// STATUS
export const changeTaskStatus = async (req, res) => {
  const parsed = statusSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      errors: parsed.error.issues,
    });
  }

  try {
    const task = await taskService.changeTaskStatus(
      req.params.taskId,
      parsed.data.status,
      req.user,
    );

    return res.status(200).json({
      success: true,
      task,
    });
  } catch (error) {
    return handleError(res, error);
  }
};


// ASSIGNMENT
export const assignUsers = async (req, res) => {
  const parsed = assignmentSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      errors: parsed.error.issues,
    });
  }

  try {
    const assignees = await taskService.assignUsers(
      req.params.taskId,
      parsed.data.userIds,
      req.user,
    );

    return res.status(200).json({
      success: true,
      assignees,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// DEPENDENCY

export const addDependency = async (req, res) => {
  const parsed = dependencySchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      errors: parsed.error.issues,
    });
  }

  try {
    const dependency = await taskService.addDependency(
      req.params.taskId,
      parsed.data.blockedByTaskId,
      req.user,
    );

    return res.status(201).json({
      success: true,
      dependency,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export const removeDependency = async (req, res) => {
  try {
    await taskService.removeDependency(
      req.params.taskId,
      req.params.blockedByTaskId,
      req.user,
    );

    return res.status(200).json({
      success: true,
      message: "Dependency removed",
    });
  } catch (error) {
    return handleError(res, error);
  }
};


// DELETE (manager only at route and service layers)
export const deleteTask = async (req, res) => {
  try {
    const task = await taskService.deleteTask(req.params.taskId, req.user);

    return res.status(200).json({
      success: true,
      message: "Task deleted",
      task,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
