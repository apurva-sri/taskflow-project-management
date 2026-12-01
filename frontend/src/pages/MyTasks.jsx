import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ListTodo, Search } from "lucide-react";

import { getMyTasks } from "../api/task.api";
import Loader from "../components/common/Loader";
import Button from "../components/common/Button";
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
} from "../utils/taskHelpers";

const MyTasks = () => {
  const [tasks, setTasks] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState({
    search: "",
    status: "",
    priority: "",
    overdue: false,
    sortBy: "dueDate",
    order: "asc",
    page: 1,
  });

  const fetchMyTasks = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = {
        page: filters.page,
        limit: 20,
        sortBy: filters.sortBy,
        order: filters.order,
        ...(filters.search ? { search: filters.search } : {}),
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.priority ? { priority: filters.priority } : {}),
        ...(filters.overdue ? { overdue: "true" } : {}),
      };

      const res = await getMyTasks(params);
      setTasks(res.tasks ?? []);
      setPagination(
        res.pagination ?? { page: 1, limit: 20, total: 0, totalPages: 1 },
      );
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load your tasks."));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchMyTasks();
  }, [fetchMyTasks]);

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">My Tasks</h1>
        <p className="mt-2 text-sm text-neutral-500">
          Every task assigned to you across all active projects.
        </p>
      </div>

      {/* Filters */}
      <div className="border border-neutral-200 bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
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
                placeholder="Search your tasks..."
                className="w-full border border-neutral-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-neutral-900"
              />
            </div>
            <Button type="submit" variant="secondary" className="py-2">
              Search
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-2">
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
              <option value="dueDate">Sort: Due Date</option>
              <option value="priority">Sort: Priority</option>
              <option value="updatedAt">Sort: Last Updated</option>
            </select>

            <select
              value={filters.order}
              onChange={(e) => updateFilter("order", e.target.value)}
              className="border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-900"
            >
              <option value="asc">Ascending</option>
              <option value="desc">Descending</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <Loader />
      ) : tasks.length === 0 ? (
        <div className="border border-neutral-200 bg-white px-6 py-16 text-center">
          <ListTodo size={36} className="mx-auto text-neutral-400" />
          <h2 className="mt-4 font-medium">No assigned tasks found</h2>
          <p className="mt-2 text-sm text-neutral-500">
            Tasks assigned to you across active projects will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="text-sm text-neutral-500">
            Showing {tasks.length} of {pagination.total} assigned{" "}
            {pagination.total === 1 ? "task" : "tasks"}
          </div>

          <div className="overflow-x-auto border border-neutral-200 bg-white">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-xs font-medium uppercase tracking-wider text-neutral-500">
                  <th className="px-4 py-3">Task</th>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Due Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {tasks.map((task) => {
                  const overdue = isTaskOverdue(task);
                  return (
                    <tr key={task.id} className="hover:bg-neutral-50/60">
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
                            {task.project.key} — {task.project.name}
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
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border border-neutral-200 bg-white px-4 py-3 text-sm">
              <span className="text-neutral-500">
                Page {pagination.page} of {pagination.totalPages}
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

export default MyTasks;
