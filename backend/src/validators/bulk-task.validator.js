import { z } from "zod";

export const bulkTaskSchema = z.object({
  taskIds: z.array(z.string().uuid()).min(1).max(100),

  action: z.discriminatedUnion("type", [
    z.object({
      type: z.literal("STATUS"),
      value: z.enum(["BACKLOG", "IN_PROGRESS", "IN_REVIEW", "DONE", "BLOCKED"]),
    }),

    z.object({
      type: z.literal("ASSIGNEES"),
      value: z.array(z.string().uuid()).max(50),
    }),

    z.object({
      type: z.literal("DUE_DATE"),
      value: z.string().datetime().nullable(),
    }),
  ]),
});
