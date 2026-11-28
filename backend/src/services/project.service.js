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
