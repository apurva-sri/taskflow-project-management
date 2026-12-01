import prisma from "../config/prisma.js";

const ACTIVE_STATUSES = ["BACKLOG", "IN_PROGRESS", "IN_REVIEW", "DONE"];

const taskSelect = {
  id: true,
  projectId: true,
  title: true,
  description: true,
  status: true,
  priority: true,
  dueDate: true,
  blockedFromStatus: true,
  createdById: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
};

async function ensureProjectAccess(projectId, user) {
  const project = await prisma.project.findFirst({
    where: {
      id: projectId,
      isArchived: false,
      ...(user.role === "MANAGER"
        ? {}
        : { members: { some: { userId: user.id } } }),
    },
  });

  if (!project) {
    throw new Error("PROJECT_NOT_FOUND");
  }

  return project;
}

async function getActiveTask(taskId) {
  const task = await prisma.task.findFirst({
    where: { id: taskId, deletedAt: null },
    select: taskSelect,
  });

  if (!task) throw new Error("TASK_NOT_FOUND");
  return task;
}

async function ensureTaskAccess(taskId, user) {
  const task = await getActiveTask(taskId);
  await ensureProjectAccess(task.projectId, user);
  return task;
}

async function addHistory(tx, data) {
  await tx.taskHistory.create({ data });
}

// CREATE TASK
export async function createTask(projectId, data, user) {
  const project = await prisma.project.findFirst({
    where: {
      id: projectId,
      isArchived: false,
      ...(user.role === "MEMBER"
        ? { members: { some: { userId: user.id } } }
        : {}),
    },
  });

  if (!project) throw new Error("PROJECT_NOT_FOUND");

  return prisma.$transaction(async (tx) => {
    const task = await tx.task.create({
      data: {
        projectId,
        title: data.title,
        description: data.description,
        priority: data.priority,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        createdById: user.id,
      },
      select: taskSelect,
    });

    await addHistory(tx, {
      taskId: task.id,
      actorId: user.id,
      eventType: "TASK_CREATED",
      metadata: {
        title: task.title,
        projectId,
      },
    });

    return task;
  });
}

// LIST TASKS IN A PROJECT
export async function getProjectTasks(projectId, user) {
  await ensureProjectAccess(projectId, user);

  return prisma.task.findMany({
    where: { projectId, deletedAt: null },
    orderBy: { updatedAt: "desc" },
    include: {
      assignees: {
        include: {
          user: {
            select: { id: true, name: true, email: true },
          },
        },
      },
      dependencies: {
        include: {
          blockedByTask: {
            select: { id: true, title: true, status: true },
          },
        },
      },
    },
  });
}

// GET ONE TASK
export async function getTask(taskId, user) {
  await ensureTaskAccess(taskId, user);

  return prisma.task.findFirst({
    where: { id: taskId, deletedAt: null },
    include: {
      project: {
        select: {
          id: true,
          key: true,
          name: true,
          isArchived: true,
        },
      },
      assignees: {
        include: {
          user: {
            select: { id: true, name: true, email: true },
          },
        },
      },
      dependencies: {
        where: {
          blockedByTask: { deletedAt: null },
        },
        include: {
          blockedByTask: {
            select: { id: true, title: true, status: true },
          },
        },
      },
      blockedBy: {
        where: {
          task: { deletedAt: null },
        },
        include: {
          task: {
            select: { id: true, title: true, status: true },
          },
        },
      },
    },
  });
}

// UPDATE TASK FIELDS
export async function updateTask(taskId, data, user) {
  const task = await ensureTaskAccess(taskId, user);

  return prisma.$transaction(async (tx) => {
    const updateData = {
      ...(data.title !== undefined && { title: data.title }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.priority !== undefined && { priority: data.priority }),
      ...(data.dueDate !== undefined && {
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
      }),
    };

    const updated = await tx.task.update({
      where: { id: taskId },
      data: updateData,
      select: taskSelect,
    });

    for (const field of Object.keys(updateData)) {
      const oldValue = task[field];
      const newValue = updated[field];

      if (String(oldValue ?? "") !== String(newValue ?? "")) {
        await addHistory(tx, {
          taskId,
          actorId: user.id,
          eventType: "FIELD_CHANGED",
          field,
          oldValue: oldValue === null ? null : oldValue,
          newValue: newValue === null ? null : newValue,
        });
      }
    }

    // When the due date changes, old alert dismissals are no longer valid.
    if (
      data.dueDate !== undefined &&
      String(task.dueDate ?? "") !== String(updated.dueDate ?? "")
    ) {
      await tx.alertDismissal.deleteMany({
        where: { taskId },
      });
    }

    return updated;
  });
}

// STATUS TRANSITIONS
const ALLOWED_TRANSITIONS = {
  BACKLOG: ["IN_PROGRESS"],
  IN_PROGRESS: ["IN_REVIEW", "BLOCKED"],
  IN_REVIEW: ["DONE", "IN_PROGRESS", "BLOCKED"],
  DONE: ["IN_PROGRESS"],
  BLOCKED: ["IN_PROGRESS", "IN_REVIEW"],
};

export async function changeTaskStatus(taskId, newStatus, user) {
  const task = await ensureTaskAccess(taskId, user);

  if (task.status === newStatus) {
    throw new Error("STATUS_UNCHANGED");
  }

  if (
    task.status === "BLOCKED" &&
    (!["IN_PROGRESS", "IN_REVIEW"].includes(newStatus) ||
      (task.blockedFromStatus && newStatus !== task.blockedFromStatus))
  ) {
    throw new Error("INVALID_UNBLOCK_TRANSITION");
  }

  // Blocking can only be done from In Progress or In Review.
  if (newStatus === "BLOCKED") {
    if (!["IN_PROGRESS", "IN_REVIEW"].includes(task.status)) {
      throw new Error("INVALID_BLOCK_TRANSITION");
    }
  } else if (task.status !== "BLOCKED") {
    const allowed = ALLOWED_TRANSITIONS[task.status] || [];

    if (!allowed.includes(newStatus)) {
      throw new Error("INVALID_STATUS_TRANSITION");
    }
  }

  // A blocked task restores its previous status when unblocked.
  const actualNewStatus =
    task.status === "BLOCKED" && newStatus !== "BLOCKED"
      ? task.blockedFromStatus
      : newStatus;

  if (!actualNewStatus) {
    throw new Error("INVALID_UNBLOCK_STATE");
  }

  // Done cannot be reached while its blockers remain unfinished.
  if (actualNewStatus === "DONE") {
    const dependencies = await prisma.taskDependency.findMany({
      where: { taskId },
      include: {
        blockedByTask: {
          select: { status: true, deletedAt: true },
        },
      },
    });

    const unfinished = dependencies.some(
      (dependency) =>
        dependency.blockedByTask.deletedAt === null &&
        dependency.blockedByTask.status !== "DONE",
    );

    if (unfinished) {
      throw new Error("TASK_HAS_UNFINISHED_BLOCKERS");
    }
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.task.update({
      where: { id: taskId },
      data: {
        status: actualNewStatus,
        blockedFromStatus: newStatus === "BLOCKED" ? task.status : null,
      },
      select: taskSelect,
    });

    await addHistory(tx, {
      taskId,
      actorId: user.id,
      eventType: "STATUS_CHANGED",
      field: "status",
      oldValue: task.status,
      newValue: actualNewStatus,
      metadata:
        newStatus === "BLOCKED"
          ? { blockedFromStatus: task.status }
          : task.status === "BLOCKED"
            ? { unblocked: true }
            : null,
    });

    return updated;
  });
}

// ASSIGN USERS
export async function assignUsers(taskId, userIds, user) {
  const task = await ensureTaskAccess(taskId, user);

  const uniqueIds = [...new Set(userIds)];

  // All assigned users must belong to the same project.
  const members = await prisma.projectMember.findMany({
    where: {
      projectId: task.projectId,
      userId: { in: uniqueIds },
    },
    select: { userId: true },
  });

  if (members.length !== uniqueIds.length) {
    throw new Error("ASSIGNEES_MUST_BE_PROJECT_MEMBERS");
  }

  return prisma.$transaction(async (tx) => {
    const existing = await tx.taskAssignee.findMany({
      where: { taskId },
      select: { userId: true },
    });

    const existingIds = existing.map((item) => item.userId);
    const toAdd = uniqueIds.filter((id) => !existingIds.includes(id));
    const toRemove = existingIds.filter((id) => !uniqueIds.includes(id));

    for (const userId of toAdd) {
      await tx.taskAssignee.create({
        data: {
          taskId,
          userId,
          assignedById: user.id,
        },
      });

      await addHistory(tx, {
        taskId,
        actorId: user.id,
        eventType: "ASSIGNED",
        metadata: { userId },
      });
    }

    for (const userId of toRemove) {
      await tx.taskAssignee.delete({
        where: {
          taskId_userId: { taskId, userId },
        },
      });

      await addHistory(tx, {
        taskId,
        actorId: user.id,
        eventType: "UNASSIGNED",
        metadata: { userId },
      });
    }

    return tx.taskAssignee.findMany({
      where: { taskId },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });
  });
}

// ADD DEPENDENCY
export async function addDependency(taskId, blockedByTaskId, user) {
  const task = await ensureTaskAccess(taskId, user);
  const blocker = await ensureTaskAccess(blockedByTaskId, user);

  if (taskId === blockedByTaskId) {
    throw new Error("SELF_DEPENDENCY");
  }

  if (task.projectId !== blocker.projectId) {
    throw new Error("CROSS_PROJECT_DEPENDENCY");
  }

  // Prevent cycles: if blocker is already dependent (directly or indirectly) on this task, adding the dependency would create a cycle.
  const visited = new Set();
  const stack = [blockedByTaskId];

  while (stack.length) {
    const current = stack.pop();
    if (visited.has(current)) continue;
    visited.add(current);

    if (current === taskId) {
      throw new Error("DEPENDENCY_CYCLE");
    }

    const next = await prisma.taskDependency.findMany({
      where: { taskId: current },
      select: { blockedByTaskId: true },
    });

    for (const item of next) {
      stack.push(item.blockedByTaskId);
    }
  }

  const dependency = await prisma.taskDependency.create({
    data: { taskId, blockedByTaskId },
    include: {
      blockedByTask: {
        select: { id: true, title: true, status: true },
      },
    },
  });

  return dependency;
}

// REMOVE DEPENDENCY
export async function removeDependency(taskId, blockedByTaskId, user) {
  await ensureTaskAccess(taskId, user);
  await ensureTaskAccess(blockedByTaskId, user);

  return prisma.taskDependency.delete({
    where: {
      taskId_blockedByTaskId: { taskId, blockedByTaskId },
    },
  });
}

// DELETE TASK (SOFT DELETE)
export async function deleteTask(taskId, user) {
  const task = await ensureTaskAccess(taskId, user);

  if (user.role !== "MANAGER") {
    throw new Error("FORBIDDEN");
  }

  return prisma.$transaction(async (tx) => {
    const deleted = await tx.task.update({
      where: { id: taskId },
      data: { deletedAt: new Date() },
      select: taskSelect,
    });

    await addHistory(tx, {
      taskId,
      actorId: user.id,
      eventType: "TASK_DELETED",
      metadata: { title: task.title },
    });

    return deleted;
  });
}
