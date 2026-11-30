import { z } from "zod";

const optionalString = z.string().trim().optional();

export const taskListSchema = z.object({
  search: optionalString,
  projectId: optionalString,
  status: z
    .enum(["BACKLOG", "IN_PROGRESS", "IN_REVIEW", "DONE", "BLOCKED"])
    .optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
  assigneeId: optionalString,
  overdue: z.enum(["true", "false"]).optional(),
  sortBy: z
    .enum(["dueDate", "priority", "updatedAt", "createdAt", "title"])
    .optional()
    .default("updatedAt"),
  order: z.enum(["asc", "desc"]).optional().default("desc"),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});
