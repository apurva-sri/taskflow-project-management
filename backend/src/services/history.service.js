import prisma from "../config/prisma.js";
import { ensureTaskAccessForHistory } from "./task-access.service.js";

export async function getTaskHistory(taskId, user) {
  await ensureTaskAccessForHistory(taskId, user);

  return prisma.taskHistory.findMany({
    where: { taskId },
    orderBy: { createdAt: "desc" },
    include: {
      actor: {
        select: { id: true, name: true, email: true },
      },
    },
  });
}
