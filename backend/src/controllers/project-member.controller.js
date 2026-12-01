import { addProjectMemberSchema } from "../validators/project-member.validator.js";
import * as projectService from "../services/project.service.js";

export const addMember = async (req, res) => {
  try {
    const validation = addProjectMemberSchema.safeParse(req.body);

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

    const membership = await projectService.addProjectMember(
      req.params.id,
      validation.data.userId,
    );

    return res.status(201).json({
      success: true,
      message: "Member added to project successfully",
      membership,
    });
  } catch (error) {
    if (error.message === "PROJECT_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    if (error.message === "USER_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "User is already a member of this project",
      });
    }

    console.error("Add member error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const removeMember = async (req, res) => {
  try {
    await projectService.removeProjectMember(
      req.params.id,
      req.params.userId,
      req.user.id,
    );

    return res.status(200).json({
      success: true,
      message: "Member removed from project successfully",
    });
  } catch (error) {
    if (error.message === "MEMBERSHIP_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Project membership not found",
      });
    }

    console.error("Remove member error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
