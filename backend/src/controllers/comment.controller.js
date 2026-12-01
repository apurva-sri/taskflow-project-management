import { commentSchema } from "../validators/comment.validator.js";
import { addComment, getTaskComments } from "../services/comment.service.js";

export const createComment = async (req, res) => {
  const parsed = commentSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      errors: parsed.error.issues,
    });
  }

  try {
    const comment = await addComment(
      req.params.taskId,
      parsed.data.content,
      req.user,
    );

    return res.status(201).json({
      success: true,
      comment,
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
      message: "Failed to create comment",
    });
  }
};

export const getComments = async (req, res) => {
  try {
    const comments = await getTaskComments(req.params.taskId, req.user);

    return res.status(200).json({
      success: true,
      count: comments.length,
      comments,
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
      message: "Failed to fetch comments",
    });
  }
};
