import {
  createProjectSchema,
  updateProjectSchema,
} from "../validators/project.validator.js";
import * as projectService from "../services/project.service.js";

export const createProject = async (req, res) => {
  try {
    const validation = createProjectSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const project = await projectService.createProject(
      validation.data,
      req.user.id,
    );

    return res.status(201).json({
      success: true,
      message: "Project created successfully",
      project,
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "Project key already exists",
      });
    }

    console.error("Create project error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getProjects = async (req, res) => {
  try {
    const archived = req.query.archived === "true";
    const projects = await projectService.getProjects(req.user, { archived });

    return res.status(200).json({
      success: true,
      count: projects.length,
      projects,
    });
  } catch (error) {
    console.error("Get projects error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getProjectById = async (req, res) => {
  try {
    const project = await projectService.getProjectById(
      req.params.id,
      req.user,
    );

    return res.status(200).json({
      success: true,
      project,
    });
  } catch (error) {
    if (error.message === "PROJECT_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    console.error("Get project error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const updateProject = async (req, res) => {
  try {
    const validation = updateProjectSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const project = await projectService.updateProject(
      req.params.id,
      validation.data,
    );

    return res.status(200).json({
      success: true,
      message: "Project updated successfully",
      project,
    });
  } catch (error) {
    if (error.message === "PROJECT_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    console.error("Update project error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const archiveProject = async (req, res) => {
  try {
    const project = await projectService.archiveProject(req.params.id);

    return res.status(200).json({
      success: true,
      message: "Project archived successfully",
      project,
    });
  } catch (error) {
    if (error.message === "PROJECT_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    if (error.message === "PROJECT_ALREADY_ARCHIVED") {
      return res.status(409).json({
        success: false,
        message: "Project is already archived",
      });
    }

    console.error("Archive project error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const restoreProject = async (req, res) => {
  try {
    const project = await projectService.restoreProject(req.params.id);

    return res.status(200).json({
      success: true,
      message: "Project restored successfully",
      project,
    });
  } catch (error) {
    if (error.message === "PROJECT_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    if (error.message === "PROJECT_NOT_ARCHIVED") {
      return res.status(409).json({
        success: false,
        message: "Project is not archived",
      });
    }

    console.error("Restore project error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};