import { taskListSchema } from "../validators/task-list.validator.js";
import { listTasks } from "../services/task-list.service.js";

const escapeCSV = (value) => {
  const text = String(value ?? "");

  return `"${text.replace(/"/g, '""')}"`;
};

export const exportTasksCSV = async (req, res) => {
  const parsed = taskListSchema.safeParse(req.query);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      errors: parsed.error.issues,
    });
  }

  try {
    const filters = parsed.data;
    let page = 1;
    let allTasks = [];

    while (true) {
      const result = await listTasks(
        { ...filters, page, limit: 100 },
        req.user,
      );

      allTasks.push(...result.tasks);

      if (page >= result.pagination.totalPages) {
        break;
      }

      page++;
    }

    const headers = [
      "Task ID",
      "Title",
      "Description",
      "Project",
      "Status",
      "Priority",
      "Due Date",
      "Assignees",
      "Created At",
      "Updated At",
    ];

    const rows = allTasks.map((task) => [
      task.id,
      task.title,
      task.description,
      task.project?.key,
      task.status,
      task.priority,
      task.dueDate?.toISOString() ?? "",
      task.assignees.map((a) => a.user.name).join("; "),
      task.createdAt.toISOString(),
      task.updatedAt.toISOString(),
    ]);

    const csv = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(",")),
    ].join("\r\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="taskflow-tasks.csv"',
    );

    return res.status(200).send("\uFEFF" + csv);
  } catch (error) {
    console.error("CSV export error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to export tasks",
    });
  }
};
