import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Download, Search, XCircle } from "lucide-react";

import { getProjects } from "../api/project.api";
import {
  bulkUpdateTasks,
  exportTasksCsv,
  listTasks,
} from "../api/task.api";
import Button from "../components/common/Button";
import Loader from "../components/common/Loader";
import {
  PRIORITY_LABELS,
  PRIORITY_OPTIONS,
  PRIORITY_STYLES,
  STATUS_LABELS,
  STATUS_OPTIONS,
  STATUS_STYLES,
  formatDate,
  getApiErrorMessage,
  isTaskOverdue,
  toIsoDueDate,
} from "../utils/taskHelpers";

const Tasks = () => {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);

  // Server-driven query state
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState({
    search: "",
    projectId: "",
    status: "",
    priority: "",
    assigneeId: "",
    overdue: false,
    sortBy: "updatedAt",
    order: "desc",
    page: 1,
  });

  // Bulk selection & action state
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkType, setBulkType] = useState("STATUS");
  const [bulkStatus, setBulkStatus] = useState("IN_PROGRESS");
  const [bulkAssigneeIds, setBulkAssigneeIds] = useState([]);
  const [bulkDueDate, setBulkDueDate] = useState("");
  const [bulkSubmitting, setBulkSubmitting] = useState(false);
  const [bulkError, setBulkError] = useState("");
  const [bulkReport, setBulkReport] = useState(null);

  const buildQueryParams = useCallback(
    (includePagination = true) => ({
      sortBy: filters.sortBy,
      order: filters.order,
      ...(includePagination ? { page: filters.page, limit: 20 } : {}),
      ...(filters.search ? { search: filters.search } : {}),
      ...(filters.projectId ? { projectId: filters.projectId } : {}),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.priority ? { priority: filters.priority } : {}),
      ...(filters.assigneeId ? { assigneeId: filters.assigneeId } : {}),
      ...(filters.overdue ? { overdue: "true" } : {}),
    }),
    [filters],
  );

  const fetchTasksData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const res = await listTasks(buildQueryParams(true));
      setTasks(res.tasks ?? []);
      setPagination(
        res.pagination ?? { page: 1, limit: 20, total: 0, totalPages: 1 },
      );
      setSelectedIds([]);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load tasks."));
    } finally {
      setLoading(false);
    }
  }, [buildQueryParams]);

  useEffect(() => {
    fetchTasksData();
  }, [fetchTasksData]);

  useEffect(() => {
    const loadFilterProjects = async () => {
      try {
        const res = await getProjects(false);
        setProjects(res.projects ?? []);
      } catch {
        // Non-blocking: filter dropdown remains optional.
      }
    };
    loadFilterProjects();
  }, []);

  const availableMembers = useMemo(() => {
    const map = new Map();
    const sourceProjects = filters.projectId
      ? projects.filter((p) => p.id === filters.projectId)
      : projects;

    for (const project of sourceProjects) {
      for (const m of project.members ?? []) {
        if (m.user && !map.has(m.user.id)) {
          map.set(m.user.id, m.user);
        }
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  }, [projects, filters.projectId]);

  const taskTitleById = useMemo(() => {
    const map = {};
    for (const t of tasks) {
      map[t.id] = t.title;
    }
    return map;
  }, [tasks]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setFilters((prev) => ({
      ...prev,
      search: searchInput.trim(),
      page: 1,
    }));
  };

  const updateFilter = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: 1,
    }));
  };

  const resetFilters = () => {
    setSearchInput("");
    setFilters({
      search: "",
      projectId: "",
      status: "",
      priority: "",
      assigneeId: "",
      overdue: false,
      sortBy: "updatedAt",
      order: "desc",
      page: 1,
    });
  };

  const allOnPageSelected =
    tasks.length > 0 && tasks.every((t) => selectedIds.includes(t.id));

  const toggleSelectAll = () => {
    if (allOnPageSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(tasks.map((t) => t.id));
    }
  };

  const toggleSelectTask = (taskId) => {
    setSelectedIds((prev) =>
      prev.includes(taskId)
        ? prev.filter((id) => id !== taskId)
        : [...prev, taskId],
    );
  };

  const toggleBulkAssignee = (userId) => {
    setBulkAssigneeIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId],
    );
  };

  const handleBulkApply = async (e) => {
    e.preventDefault();
    if (selectedIds.length === 0) return;

    setBulkError("");
    setBulkReport(null);
    setBulkSubmitting(true);

    try {
      let action;
      if (bulkType === "STATUS") {
        action = { type: "STATUS", value: bulkStatus };
      } else if (bulkType === "ASSIGNEES") {
        action = { type: "ASSIGNEES", value: bulkAssigneeIds };
      } else {
        action = {
          type: "DUE_DATE",
          value: bulkDueDate ? toIsoDueDate(bulkDueDate) : null,
        };
      }

      const snapshotTitles = { ...taskTitleById };
      const res = await bulkUpdateTasks(selectedIds, action);

      setBulkReport({
        succeeded: res.succeeded ?? 0,
        failed: res.failed ?? 0,
        results: (res.results ?? []).map((item) => ({
          ...item,
          title: snapshotTitles[item.taskId] || item.taskId,
        })),
      });

      await fetchTasksData();
      window.dispatchEvent(new Event("taskflow:alerts-changed"));
    } catch (err) {
      setBulkError(getApiErrorMessage(err, "Bulk update failed."));
    } finally {
      setBulkSubmitting(false);
    }
  };

  const handleExportCsv = async () => {
    setError("");
    setExporting(true);

    try {
      const blob = await exportTasksCsv(buildQueryParams(false));
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "taskflow-tasks.csv");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to export CSV."));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">All Tasks</h1>
          <p className="mt-2 text-sm text-neutral-500">
            Search, filter, sort, bulk-update, and export tasks across your
            accessible projects.
          </p>
        </div>

        <Button
          variant="secondary"
          onClick={handleExportCsv}
          disabled={exporting}
        >
          <Download size={16} />
          {exporting ? "Exporting..." : "Export CSV"}
        </Button>
      </div>

      {/* Filter Toolbar (server-driven) */}
      <div className="space-y-3 border border-neutral-200 bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2">
            <div className="relative flex-1">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
              />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search task titles and descriptions..."
                className="w-full border border-neutral-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-neutral-900"
              />
            </div>
            <Button type="submit" variant="secondary" className="py-2">
              Search
            </Button>
          </form>

          <button
            type="button"
            onClick={resetFilters}
            className="text-left text-xs font-medium text-neutral-500 hover:text-neutral-900"
          >
            Reset filters
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filters.projectId}
            onChange={(e) => updateFilter("projectId", e.target.value)}
            className="border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-900"
          >
            <option value="">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.key} — {p.name}
              </option>
            ))}
          </select>

          <select
            value={filters.status}
            onChange={(e) => updateFilter("status", e.target.value)}
            className="border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-900"
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>

          <select
            value={filters.priority}
            onChange={(e) => updateFilter("priority", e.target.value)}
            className="border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-900"
          >
            <option value="">All Priorities</option>
            {PRIORITY_OPTIONS.map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABELS[p]}
              </option>
            ))}
          </select>

          <select
            value={filters.assigneeId}
            onChange={(e) => updateFilter("assigneeId", e.target.value)}
            className="border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-900"
          >
            <option value="">All Assignees</option>
            {availableMembers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          <label className="flex cursor-pointer items-center gap-2 border border-neutral-300 bg-white px-3 py-2 text-sm">
            <input
              type="checkbox"
              checked={filters.overdue}
              onChange={(e) => updateFilter("overdue", e.target.checked)}
            />
            <span>Overdue only</span>
          </label>

          <select
            value={filters.sortBy}
            onChange={(e) => updateFilter("sortBy", e.target.value)}
            className="border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-900"
          >
            <option value="updatedAt">Sort: Last Updated</option>
            <option value="dueDate">Sort: Due Date</option>
            <option value="priority">Sort: Priority</option>
          </select>

          <select
            value={filters.order}
            onChange={(e) => updateFilter("order", e.target.value)}
            className="border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-900"
          >
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <form
          onSubmit={handleBulkApply}
          className="space-y-3 border border-neutral-900 bg-white p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold">
              {selectedIds.length}{" "}
              {selectedIds.length === 1 ? "task" : "tasks"} selected
            </p>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-xs text-neutral-500 hover:text-neutral-900"
            >
              Clear selection
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={bulkType}
              onChange={(e) => setBulkType(e.target.value)}
              className="border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-900"
            >
              <option value="STATUS">Change Status</option>
              <option value="ASSIGNEES">Set Assignees</option>
              <option value="DUE_DATE">Set Due Date</option>
            </select>

            {bulkType === "STATUS" && (
              <select
                value={bulkStatus}
                onChange={(e) => setBulkStatus(e.target.value)}
                className="border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-900"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            )}

            {bulkType === "DUE_DATE" && (
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={bulkDueDate}
                  onChange={(e) => setBulkDueDate(e.target.value)}
                  className="border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
                />
                {bulkDueDate && (
                  <button
                    type="button"
                    onClick={() => setBulkDueDate("")}
                    className="text-xs text-neutral-500 hover:text-neutral-900"
                  >
                    Clear (unset due date)
                  </button>
                )}
              </div>
            )}

            {bulkType === "ASSIGNEES" && (
              <div className="flex flex-wrap gap-2 border border-neutral-200 p-2">
                {availableMembers.length === 0 ? (
                  <span className="text-xs text-neutral-500">
                    No members available.
                  </span>
                ) : (
                  availableMembers.map((m) => (
                    <label
                      key={m.id}
                      className="flex cursor-pointer items-center gap-1.5 text-xs"
                    >
                      <input
                        type="checkbox"
                        checked={bulkAssigneeIds.includes(m.id)}
                        onChange={() => toggleBulkAssignee(m.id)}
                      />
                      <span>{m.name}</span>
                    </label>
                  ))
                )}
              </div>
            )}

            <Button type="submit" disabled={bulkSubmitting} className="py-2">
              {bulkSubmitting ? "Applying..." : "Apply to Selected"}
            </Button>
          </div>

          {bulkError && (
            <div className="border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {bulkError}
            </div>
          )}
        </form>
      )}

      {/* Bulk Per-Task Report */}
      {bulkReport && (
        <div className="space-y-3 border border-neutral-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">
              Bulk Update Result: {bulkReport.succeeded} succeeded,{" "}
              {bulkReport.failed} rejected
            </p>
            <button
              type="button"
              onClick={() => setBulkReport(null)}
              className="text-xs text-neutral-500 hover:text-neutral-900"
            >
              Dismiss
            </button>
          </div>

          <ul className="divide-y divide-neutral-100 text-sm">
            {bulkReport.results.map((item) => (
              <li
                key={item.taskId}
                className="flex items-start justify-between gap-3 py-2"
              >
                <div className="flex items-start gap-2">
                  {item.success ? (
                    <CheckCircle2
                      size={16}
                      className="mt-0.5 shrink-0 text-emerald-600"
                    />
                  ) : (
                    <XCircle
                      size={16}
                      className="mt-0.5 shrink-0 text-red-600"
                    />
                  )}
                  <span className="font-medium">{item.title}</span>
                </div>
                <span
                  className={`text-xs ${
                    item.success ? "text-emerald-700" : "text-red-700"
                  }`}
                >
                  {item.success ? "Updated" : item.reason}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {error && (
        <div className="border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Task Table */}
      {loading ? (
        <Loader />
      ) : tasks.length === 0 ? (
        <div className="border border-neutral-200 bg-white px-6 py-16 text-center">
          <p className="font-medium">No matching tasks</p>
          <p className="mt-2 text-sm text-neutral-500">
            Try adjusting your search or filter criteria.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="text-sm text-neutral-500">
            Total matches: {pagination.total} (showing {tasks.length} on page{" "}
            {pagination.page} of {Math.max(1, pagination.totalPages)})
          </div>

          <div className="overflow-x-auto border border-neutral-200 bg-white">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-xs font-medium uppercase tracking-wider text-neutral-500">
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label="Select all tasks on page"
                      checked={allOnPageSelected}
                      onChange={toggleSelectAll}
                    />
                  </th>
                  <th className="px-4 py-3">Task</th>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Due Date</th>
                  <th className="px-4 py-3">Assignees</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {tasks.map((task) => {
                  const overdue = isTaskOverdue(task);
                  const checked = selectedIds.includes(task.id);

                  return (
                    <tr
                      key={task.id}
                      className={
                        checked ? "bg-neutral-50" : "hover:bg-neutral-50/60"
                      }
                    >
                      <td className="px-4 py-3.5">
                        <input
                          type="checkbox"
                          aria-label={`Select ${task.title}`}
                          checked={checked}
                          onChange={() => toggleSelectTask(task.id)}
                        />
                      </td>

                      <td className="px-4 py-3.5">
                        <Link
                          to={`/tasks/${task.id}`}
                          className="font-medium text-neutral-900 hover:underline"
                        >
                          {task.title}
                        </Link>
                      </td>

                      <td className="px-4 py-3.5">
                        {task.project ? (
                          <Link
                            to={`/projects/${task.project.id}`}
                            className="text-xs font-medium text-neutral-600 hover:underline"
                          >
                            {task.project.key}
                          </Link>
                        ) : (
                          "-"
                        )}
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-block border px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[task.status]}`}
                        >
                          {STATUS_LABELS[task.status]}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-block border px-2 py-0.5 text-xs font-medium ${PRIORITY_STYLES[task.priority]}`}
                        >
                          {PRIORITY_LABELS[task.priority]}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={
                              overdue
                                ? "font-medium text-red-600"
                                : "text-neutral-600"
                            }
                          >
                            {formatDate(task.dueDate)}
                          </span>
                          {overdue && (
                            <span className="border border-red-200 bg-red-50 px-1.5 py-0.5 text-[11px] font-medium text-red-700">
                              Overdue
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-xs text-neutral-600">
                        {task.assignees?.length > 0
                          ? task.assignees.map((a) => a.user?.name).join(", ")
                          : "Unassigned"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border border-neutral-200 bg-white px-4 py-3 text-sm">
              <span className="text-neutral-500">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total}{" "}
                total)
              </span>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  disabled={pagination.page <= 1}
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, page: prev.page - 1 }))
                  }
                  className="py-1.5"
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, page: prev.page + 1 }))
                  }
                  className="py-1.5"
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Tasks;
