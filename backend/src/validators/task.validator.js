import { z } from "zod";

export const createTaskSchema = z.object({
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(5000).optional().default(""),
  priority: z
    .enum(["LOW", "MEDIUM", "HIGH", "URGENT"])
    .optional()
    .default("MEDIUM"),
  dueDate: z.string().datetime().nullable().optional(),
});

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(2).max(200).optional(),
    description: z.string().trim().max(5000).optional(),
    priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
    dueDate: z.string().datetime().nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export const statusSchema = z.object({
  status: z.enum(["BACKLOG", "IN_PROGRESS", "IN_REVIEW", "DONE", "BLOCKED"]),
});

export const assignmentSchema = z.object({
  userIds: z.array(z.string().uuid()).max(50),
});

export const dependencySchema = z.object({
  blockedByTaskId: z.string().uuid(),
});
