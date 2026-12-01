import prisma from "../config/prisma.js";
import { ensureTaskAccessForHistory } from "./task-access.service.js";

export async function addComment(taskId, content, user) {
  await ensureTaskAccessForHistory(taskId, user);

  return prisma.$transaction(async (tx) => {
    const comment = await tx.comment.create({
      data: {
        taskId,
        authorId: user.id,
        content,
      },
      include: {
        author: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    await tx.taskHistory.create({
      data: {
        taskId,
        actorId: user.id,
        eventType: "COMMENT_ADDED",
        metadata: {
          commentId: comment.id,
        },
      },
    });

    return comment;
  });
}

export async function getTaskComments(taskId, user) {
  await ensureTaskAccessForHistory(taskId, user);

  return prisma.comment.findMany({
    where: { taskId },
    orderBy: { createdAt: "asc" },
    include: {
      author: {
        select: { id: true, name: true, email: true },
      },
    },
  });
}
