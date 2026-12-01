import prisma from "../config/prisma.js";

export const createProject = async (data, managerId) => {
  const projectKey = data.key.toUpperCase();

  return prisma.$transaction(async (tx) => {
    const project = await tx.project.create({
      data: {
        key: projectKey,
        name: data.name,
        description: data.description,
        ownerId: managerId,
      },
    });

    // Automatically add the project owner as a project member.
    await tx.projectMember.create({
      data: {
        projectId: project.id,
        userId: managerId,
      },
    });

    return project;
  });
};

export const getProjects = async (user, { archived = false } = {}) => {
  const membersInclude = {
    members: {
      select: {
        id: true,
        userId: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    },
  };

  if (user.role === "MANAGER") {
    return prisma.project.findMany({
      where: {
        isArchived: archived,
      },
      include: membersInclude,
      orderBy: {
        updatedAt: "desc",
      },
    });
  }

  return prisma.project.findMany({
    where: {
      isArchived: false,
      members: {
        some: {
          userId: user.id,
        },
      },
    },
    include: membersInclude,
    orderBy: {
      updatedAt: "desc",
    },
  });
};

export const addProjectMember = async (projectId, userId) => {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true },
  });

  if (!project) {
    throw new Error("PROJECT_NOT_FOUND");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true },
  });

  if (!user) {
    throw new Error("USER_NOT_FOUND");
  }

  const membership = await prisma.projectMember.create({
    data: {
      projectId,
      userId,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
    },
  });

  return membership;
};

export const removeProjectMember = async (projectId, userId, actorId = null) => {
  const membership = await prisma.projectMember.findUnique({
    where: {
      projectId_userId: {
        projectId,
        userId,
      },
    },
  });

  if (!membership) {
    throw new Error("MEMBERSHIP_NOT_FOUND");
  }

  await prisma.$transaction(async (tx) => {
    const existingAssignments = await tx.taskAssignee.findMany({
      where: {
        userId,
        task: {
          projectId,
        },
      },
      select: {
        taskId: true,
      },
    });

    if (existingAssignments.length > 0) {
      await tx.taskAssignee.deleteMany({
        where: {
          userId,
          task: {
            projectId,
          },
        },
      });

      await tx.taskHistory.createMany({
        data: existingAssignments.map(({ taskId }) => ({
          taskId,
          actorId,
          eventType: "UNASSIGNED",
          metadata: {
            userId,
            reason: "Removed from project",
          },
        })),
      });
    }

    await tx.projectMember.delete({
      where: {
        projectId_userId: {
          projectId,
          userId,
        },
      },
    });
  });

  return { projectId, userId };
};

export const getProjectById = async (projectId, user) => {
  const project = await prisma.project.findFirst({
    where: {
      id: projectId,
      ...(user.role === "MEMBER"
        ? {
            isArchived: false,
            members: {
              some: {
                userId: user.id,
              },
            },
          }
        : {}),
    },
    include: {
      owner: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
      members: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
            },
          },
        },
        orderBy: {
          joinedAt: "asc",
        },
      },
    },
  });

  if (!project) {
    throw new Error("PROJECT_NOT_FOUND");
  }

  return project;
};

export const updateProject = async (projectId, data) => {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true },
  });

  if (!project) {
    throw new Error("PROJECT_NOT_FOUND");
  }

  return prisma.project.update({
    where: { id: projectId },
    data,
  });
};

export const archiveProject = async (projectId) => {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
  });

  if (!project) {
    throw new Error("PROJECT_NOT_FOUND");
  }

  if (project.isArchived) {
    throw new Error("PROJECT_ALREADY_ARCHIVED");
  }

  return prisma.project.update({
    where: { id: projectId },
    data: {
      isArchived: true,
    },
  });
};

export const restoreProject = async (projectId) => {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
  });

  if (!project) {
    throw new Error("PROJECT_NOT_FOUND");
  }

  if (!project.isArchived) {
    throw new Error("PROJECT_NOT_ARCHIVED");
  }

  return prisma.project.update({
    where: { id: projectId },
    data: {
      isArchived: false,
    },
  });
};