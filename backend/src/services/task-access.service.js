import prisma from "../config/prisma.js";

export async function ensureTaskAccessForHistory(taskId, user) {
  const task = await prisma.task.findFirst({
    where: {
      id: taskId,
      deletedAt: null,
      project: {
        isArchived: false,
        ...(user.role === "MEMBER"
          ? { members: { some: { userId: user.id } } }
          : {}),
      },
    },
    select: { id: true },
  });

  if (!task) {
    throw new Error("TASK_NOT_FOUND");
  }

  return task;
}
