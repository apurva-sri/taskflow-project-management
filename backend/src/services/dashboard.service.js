import prisma from "../config/prisma.js";

export async function getDashboard(user) {
  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);

  const weekStart = new Date(startOfToday);
  const day = weekStart.getDay();
  weekStart.setDate(weekStart.getDate() - ((day + 6) % 7));
  weekStart.setHours(0, 0, 0, 0);

  const endOfWeek = new Date(startOfToday);
  endOfWeek.setDate(endOfWeek.getDate() + 7);

  const eightWeeksAgo = new Date(startOfToday);
  eightWeeksAgo.setDate(eightWeeksAgo.getDate() - 56);

  const projectFilter = {
    isArchived: false,
    ...(user.role === "MEMBER"
      ? { members: { some: { userId: user.id } } }
      : {}),
  };

  const taskWhere = {
    deletedAt: null,
    project: projectFilter,
  };

  const tasks = await prisma.task.findMany({
    where: taskWhere,
    select: {
      id: true,
      status: true,
      priority: true,
      dueDate: true,
      projectId: true,
      assignees: {
        select: {
          userId: true,
          user: { select: { name: true } },
        },
      },
    },
  });

  const openTasks = tasks.filter((t) => t.status !== "DONE");
  const overdueTasks = openTasks.filter(
    (t) => t.dueDate && t.dueDate < startOfToday,
  );
  const dueThisWeek = openTasks.filter(
    (t) => t.dueDate && t.dueDate >= startOfToday && t.dueDate < endOfWeek,
  );

  const statusBreakdown = {};
  for (const task of tasks) {
    statusBreakdown[task.status] = (statusBreakdown[task.status] || 0) + 1;
  }

  const assigneeBreakdown = {};
  for (const task of tasks) {
    for (const assignment of task.assignees) {
      const name = assignment.user.name;
      assigneeBreakdown[name] = (assigneeBreakdown[name] || 0) + 1;
    }
  }

  const completedEvents = await prisma.taskHistory.findMany({
    where: {
      eventType: "STATUS_CHANGED",
      field: "status",
      newValue: { equals: "DONE" },
      createdAt: { gte: eightWeeksAgo },
      task: taskWhere,
    },
    select: { createdAt: true },
  });

  // Create weekly buckets, oldest to newest.
  const completionTrend = [];

  for (let week = 7; week >= 0; week--) {
    const weekStart = new Date(startOfToday);
    weekStart.setDate(weekStart.getDate() - week * 7);
    weekStart.setHours(0, 0, 0, 0);

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    const count = completedEvents.filter(
      (event) => event.createdAt >= weekStart && event.createdAt < weekEnd,
    ).length;

    completionTrend.push({
      weekStart: weekStart.toISOString(),
      completed: count,
    });
  }

  return {
    summary: {
      totalTasks: tasks.length,
      openTasks: openTasks.length,
      overdueTasks: overdueTasks.length,
      dueThisWeek: dueThisWeek.length,
      completedTasks: tasks.filter((t) => t.status === "DONE").length,
      completedThisWeek: completedEvents.filter(
        (event) => event.createdAt >= weekStart,
      ).length,
    },
    statusBreakdown,
    assigneeBreakdown,
    completionTrend,
  };
}
