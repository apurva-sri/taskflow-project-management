import prisma from "../config/prisma.js";

export async function getOverdueAlerts(userId) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const tasks = await prisma.task.findMany({
    where: {
      deletedAt: null,
      status: { not: "DONE" },
      dueDate: { lt: today },
      project: { isArchived: false },
      assignees: { some: { userId } },
    },
    include: {
      project: {
        select: { id: true, key: true, name: true },
      },
      alertDismissals: {
        where: { userId },
      },
    },
    orderBy: { dueDate: "asc" },
  });

  // A dismissal only applies to the due date that was dismissed.
  const alerts = tasks.filter((task) => {
    const dismissal = task.alertDismissals[0];

    if (!dismissal) return true;

    return dismissal.dismissedDueDate.getTime() !== task.dueDate.getTime();
  });

  return alerts.map((task) => ({
    id: task.id,
    title: task.title,
    status: task.status,
    priority: task.priority,
    dueDate: task.dueDate,
    project: task.project,
  }));
}

export async function dismissOverdueAlert(taskId, userId) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const task = await prisma.task.findFirst({
    where: {
      id: taskId,
      deletedAt: null,
      status: { not: "DONE" },
      dueDate: { lt: today },
      project: { isArchived: false },
      assignees: { some: { userId } },
    },
    select: {
      id: true,
      dueDate: true,
    },
  });

  if (!task) {
    throw new Error("ALERT_NOT_FOUND");
  }

  return prisma.alertDismissal.upsert({
    where: {
      taskId_userId: { taskId, userId },
    },
    update: {
      dismissedDueDate: task.dueDate,
      dismissedAt: new Date(),
    },
    create: {
      taskId,
      userId,
      dismissedDueDate: task.dueDate,
    },
  });
}
