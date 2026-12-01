import prisma from "../config/prisma.js";

export async function listTasks(filters, user) {
  const {
    search,
    projectId,
    status,
    priority,
    assigneeId,
    overdue,
    sortBy,
    order,
    page,
    limit,
  } = filters;

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  // Only tasks from projects the user is authorized to access.
  const projectFilter = {
    isArchived: false,
    ...(user.role === "MEMBER"
      ? {
          members: {
            some: { userId: user.id },
          },
        }
      : {}),
    ...(projectId ? { id: projectId } : {}),
  };

  
const conditions = [{ deletedAt: null }, { project: projectFilter }];

if (status) {
  conditions.push({ status });
}

if (priority) {
  conditions.push({ priority });
}

if (search) {
  conditions.push({
    OR: [
      { title: { contains: search, mode: "insensitive" } },
      { description: { contains: search, mode: "insensitive" } },
    ],
  });
}

if (assigneeId) {
  conditions.push({
    assignees: { some: { userId: assigneeId } },
  });
}

if (overdue === "true") {
  conditions.push({
    dueDate: { lt: startOfToday },
    status: { not: "DONE" },
  });
}

const where = { AND: conditions };


  const [total, tasks] = await prisma.$transaction([
    prisma.task.count({ where }),

    prisma.task.findMany({
      where,
      orderBy: {
        [sortBy]: order,
      },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        project: {
          select: {
            id: true,
            key: true,
            name: true,
          },
        },
        assignees: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    }),
  ]);

  return {
    tasks,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}


//List User Tasks
export async function listMyTasks(filters, user) {
  const { search, status, priority, overdue, sortBy, order, page, limit } =
    filters;

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const conditions = [
    { deletedAt: null },
    { assignees: { some: { userId: user.id } } },
    { project: { isArchived: false } },
  ];

  if (status) conditions.push({ status });
  if (priority) conditions.push({ priority });

  if (search) {
    conditions.push({
      OR: [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ],
    });
  }

  if (overdue === "true") {
    conditions.push({
      dueDate: { lt: startOfToday },
      status: { not: "DONE" },
    });
  }

  const where = { AND: conditions };

  const [total, tasks] = await prisma.$transaction([
    prisma.task.count({ where }),

    prisma.task.findMany({
      where,
      orderBy: { [sortBy]: order },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        project: {
          select: { id: true, key: true, name: true },
        },
        assignees: {
          include: {
            user: {
              select: { id: true, name: true, email: true },
            },
          },
        },
      },
    }),
  ]);

  return {
    tasks,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}
