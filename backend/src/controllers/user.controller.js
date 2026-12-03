import prisma from "../config/prisma.js";
import { registerUser } from "../services/auth.service.js";
import { registerSchema } from "../validators/auth.validator.js";

export const getUsers = async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        _count: {
          select: {
            taskAssignments: {
              where: {
                task: {
                  deletedAt: null,
                  project: {
                    isArchived: false,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: {
        name: "asc",
      },
    });

    const formattedUsers = users.map(({ _count, ...user }) => ({
      ...user,
      assignedTaskCount: _count.taskAssignments,
    }));

    return res.status(200).json({
      success: true,
      users: formattedUsers,
    });
  } catch (error) {
    console.error("Get users error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const createManager = async (req, res) => {
  try {
    const validation = registerSchema.safeParse(req.body);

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

    const { user } = await registerUser({
      ...validation.data,
      role: "MANAGER",
    });

    return res.status(201).json({
      success: true,
      message: "Manager account created successfully",
      user,
    });
  } catch (error) {
    if (error.message === "EMAIL_ALREADY_EXISTS") {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    console.error("Create manager error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
