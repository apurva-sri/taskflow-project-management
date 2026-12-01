import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  History,
  Link2,
  MessageSquare,
  Trash2,
  Users,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { getProjectById } from "../api/project.api";
import {
  addTaskComment,
  addTaskDependency,
  assignTaskUsers,
  changeTaskStatus,
  deleteTask,
  getProjectTasks,
  getTaskById,
  getTaskComments,
  getTaskHistory,
  removeTaskDependency,
  updateTask,
} from "../api/task.api";
import Button from "../components/common/Button";
import Loader from "../components/common/Loader";
import {
  PRIORITY_LABELS,
  PRIORITY_OPTIONS,
  PRIORITY_STYLES,
  STATUS_LABELS,
  STATUS_STYLES,
  formatDate,
  formatDateTime,
  getApiErrorMessage,
  getAvailableStatusTransitions,
  isTaskOverdue,
  toDateInputValue,
  toIsoDueDate,
} from "../utils/taskHelpers";

const formatHistoryEvent = (entry, memberNameById, commentById) => {
  const actor = entry.actor?.name || "System";

  switch (entry.eventType) {
    case "TASK_CREATED":
      return `${actor} created this task`;
    case "STATUS_CHANGED":
      return `${actor} changed status from ${STATUS_LABELS[entry.oldValue] ?? entry.oldValue} to ${STATUS_LABELS[entry.newValue] ?? entry.newValue}`;
    case "FIELD_CHANGED": {
      const formatFieldValue = (val) => {
        if (entry.field === "dueDate") return formatDate(val);
        if (entry.field === "priority") return PRIORITY_LABELS[val] ?? val ?? "empty";
        return val || "empty";
      };
      return `${actor} updated ${entry.field} (${formatFieldValue(entry.oldValue)} → ${formatFieldValue(entry.newValue)})`;
    }
    case "ASSIGNED": {
      const targetName = memberNameById[entry.metadata?.userId];
      return targetName
        ? `${actor} assigned ${targetName}`
        : `${actor} assigned a member`;
    }
    case "UNASSIGNED": {
      const targetName = memberNameById[entry.metadata?.userId];
      return targetName
        ? `${actor} unassigned ${targetName}`
        : `${actor} unassigned a member`;
    }
    case "COMMENT_ADDED": {
      const comment = commentById[entry.metadata?.commentId];
      return comment
        ? `${actor} commented: "${comment.content}"`
        : `${actor} added a comment`;
    }
    case "TASK_DELETED":
      return `${actor} deleted this task`;
    default:
      return `${actor} updated the task`;
  }
};

const TaskDetails = () => {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isManager = user?.role === "MANAGER";

  const [task, setTask] = useState(null);
  const [projectMembers, setProjectMembers] = useState([]);
  const [projectTasks, setProjectTasks] = useState([]);
  const [comments, setComments] = useState([]);
  const [history, setHistory] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  // Edit form
  const [form, setForm] = useState({
    title: "",
    description: "",
    priority: "MEDIUM",
    dueDate: "",
  });
  const [savingDetails, setSavingDetails] = useState(false);
  const [detailsSuccess, setDetailsSuccess] = useState("");

  // Assignees
  const [selectedAssignees, setSelectedAssignees] = useState([]);
  const [savingAssignees, setSavingAssignees] = useState(false);

  // Dependencies
  const [blockerId, setBlockerId] = useState("");
  const [savingDependency, setSavingDependency] = useState(false);

  // Comments
  const [commentText, setCommentText] = useState("");
  const [postingComment, setPostingComment] = useState(false);

  // Status / delete
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadTaskBundle = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [taskRes, commentsRes, historyRes] = await Promise.all([
        getTaskById(taskId),
        getTaskComments(taskId),
        getTaskHistory(taskId),
      ]);

      const loadedTask = taskRes.task;
      setTask(loadedTask);
      setComments(commentsRes.comments ?? []);
      setHistory(historyRes.history ?? []);

      setForm({
        title: loadedTask.title ?? "",
        description: loadedTask.description ?? "",
        priority: loadedTask.priority ?? "MEDIUM",
        dueDate: toDateInputValue(loadedTask.dueDate),
      });
      setSelectedAssignees(
        (loadedTask.assignees ?? []).map((item) => item.userId),
      );

      if (loadedTask.projectId) {
        const [projectRes, tasksRes] = await Promise.all([
          getProjectById(loadedTask.projectId),
          getProjectTasks(loadedTask.projectId),
        ]);
        setProjectMembers(projectRes.project?.members ?? []);
        setProjectTasks(tasksRes.tasks ?? []);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load task details."));
    } finally {
      setLoading(false);
    }
  }, [taskId]);

  useEffect(() => {
    loadTaskBundle();
  }, [loadTaskBundle]);

  const refreshTaskAndHistory = async () => {
    const [taskRes, historyRes] = await Promise.all([
      getTaskById(taskId),
      getTaskHistory(taskId),
    ]);
    const loadedTask = taskRes.task;
    setTask(loadedTask);
    setHistory(historyRes.history ?? []);
    setForm({
      title: loadedTask.title ?? "",
      description: loadedTask.description ?? "",
      priority: loadedTask.priority ?? "MEDIUM",
      dueDate: toDateInputValue(loadedTask.dueDate),
    });
    setSelectedAssignees(
      (loadedTask.assignees ?? []).map((item) => item.userId),
    );
  };

  const memberNameById = useMemo(() => {
    const map = {};
    for (const m of projectMembers) {
      if (m.userId && m.user?.name) {
        map[m.userId] = m.user.name;
      }
    }
    return map;
  }, [projectMembers]);

  const commentById = useMemo(() => {
    const map = {};
    for (const c of comments) {
      if (c.id) {
        map[c.id] = c;
      }
    }
    return map;
  }, [comments]);

  const availableBlockers = useMemo(() => {
    const existingIds = new Set(
      (task?.dependencies ?? []).map((d) => d.blockedByTaskId),
    );
    return projectTasks.filter(
      (t) => t.id !== taskId && !existingIds.has(t.id),
    );
  }, [projectTasks, task, taskId]);

  const handleSaveDetails = async (e) => {
    e.preventDefault();
    setActionError("");
    setDetailsSuccess("");
    setSavingDetails(true);

    try {
      await updateTask(taskId, {
        title: form.title.trim(),
        description: form.description.trim(),
        priority: form.priority,
        dueDate: toIsoDueDate(form.dueDate),
      });
      await refreshTaskAndHistory();
      setDetailsSuccess("Task details saved.");
      window.dispatchEvent(new Event("taskflow:alerts-changed"));
    } catch (err) {
      setActionError(getApiErrorMessage(err, "Unable to update task."));
    } finally {
      setSavingDetails(false);
    }
  };

  const handleStatusTransition = async (nextStatus) => {
    setActionError("");
    setUpdatingStatus(true);

    try {
      await changeTaskStatus(taskId, nextStatus);
      await refreshTaskAndHistory();
      window.dispatchEvent(new Event("taskflow:alerts-changed"));
    } catch (err) {
      setActionError(getApiErrorMessage(err, "Unable to change status."));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const toggleAssignee = (userId) => {
    setSelectedAssignees((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId],
    );
  };

  const handleSaveAssignees = async (e) => {
    e.preventDefault();
    setActionError("");
    setSavingAssignees(true);

    try {
      await assignTaskUsers(taskId, selectedAssignees);
      await refreshTaskAndHistory();
      window.dispatchEvent(new Event("taskflow:alerts-changed"));
    } catch (err) {
      setActionError(getApiErrorMessage(err, "Unable to update assignees."));
    } finally {
      setSavingAssignees(false);
    }
  };

  const handleAddDependency = async (e) => {
    e.preventDefault();
    if (!blockerId) return;

    setActionError("");
    setSavingDependency(true);

    try {
      await addTaskDependency(taskId, blockerId);
      setBlockerId("");
      await refreshTaskAndHistory();
    } catch (err) {
      setActionError(getApiErrorMessage(err, "Unable to add dependency."));
    } finally {
      setSavingDependency(false);
    }
  };

  const handleRemoveDependency = async (blockedByTaskId) => {
    setActionError("");
    setSavingDependency(true);

    try {
      await removeTaskDependency(taskId, blockedByTaskId);
      await refreshTaskAndHistory();
    } catch (err) {
      setActionError(getApiErrorMessage(err, "Unable to remove dependency."));
    } finally {
      setSavingDependency(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    setActionError("");
    setPostingComment(true);

    try {
      await addTaskComment(taskId, commentText.trim());
      setCommentText("");
      const [commentsRes, historyRes] = await Promise.all([
        getTaskComments(taskId),
        getTaskHistory(taskId),
      ]);
      setComments(commentsRes.comments ?? []);
      setHistory(historyRes.history ?? []);
    } catch (err) {
      setActionError(getApiErrorMessage(err, "Unable to post comment."));
    } finally {
      setPostingComment(false);
    }
  };

  const handleDeleteTask = async () => {
    const confirmed = window.confirm(
      `Delete "${task.title}"? Its history will remain preserved.`,
    );
    if (!confirmed) return;

    setActionError("");
    setDeleting(true);

    try {
      await deleteTask(taskId);
      window.dispatchEvent(new Event("taskflow:alerts-changed"));
      navigate(`/projects/${task.projectId}`, { replace: true });
    } catch (err) {
      setActionError(getApiErrorMessage(err, "Unable to delete task."));
      setDeleting(false);
    }
  };

  if (loading) {
    return <Loader />;
  }

  if (error) {
    return (
      <div className="space-y-4">
        <Link
          to="/projects"
          className="inline-flex items-center gap-2 text-sm text-neutral-600 hover:text-neutral-900"
        >
          <ArrowLeft size={16} />
          Back to Projects
        </Link>

        <div className="border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      </div>
    );
  }

  if (!task) return null;

  const overdue = isTaskOverdue(task);
  const transitions = getAvailableStatusTransitions(task);

  return (
    <div className="space-y-6">
      {/* Top navigation & summary */}
      <div>
        <Link
          to={`/projects/${task.projectId}`}
          className="inline-flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-900"
        >
          <ArrowLeft size={16} />
          Back to {task.project ? `${task.project.key} — ${task.project.name}` : "Project"}
        </Link>

        <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`border px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLES[task.status]}`}
              >
                {STATUS_LABELS[task.status]}
              </span>
              <span
                className={`border px-2.5 py-0.5 text-xs font-medium ${PRIORITY_STYLES[task.priority]}`}
              >
                {PRIORITY_LABELS[task.priority]}
              </span>
              {overdue && (
                <span className="border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700">
                  Overdue
                </span>
              )}
              {task.dueDate && (
                <span className="inline-flex items-center gap-1.5 text-xs text-neutral-500">
                  <Calendar size={14} />
                  Due {formatDate(task.dueDate)}
                </span>
              )}
            </div>

            <h1 className="mt-3 text-2xl font-semibold tracking-tight">
              {task.title}
            </h1>
          </div>

          {isManager && (
            <Button
              variant="danger"
              onClick={handleDeleteTask}
              disabled={deleting}
            >
              <Trash2 size={16} />
              {deleting ? "Deleting..." : "Delete Task"}
            </Button>
          )}
        </div>
      </div>

      {actionError && (
        <div className="flex items-center justify-between border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError("")}
            className="text-xs font-medium underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Left column: Edit details, Comments, History */}
        <div className="space-y-6 xl:col-span-2">
          {/* Edit task form */}
          <form
            onSubmit={handleSaveDetails}
            className="space-y-4 border border-neutral-200 bg-white p-6"
          >
            <h2 className="text-lg font-semibold">Task Details</h2>

            <div>
              <label
                htmlFor="detail-title"
                className="mb-2 block text-sm font-medium"
              >
                Title
              </label>
              <input
                id="detail-title"
                type="text"
                required
                minLength={2}
                maxLength={200}
                value={form.title}
                onChange={(e) => {
                  setDetailsSuccess("");
                  setForm((prev) => ({ ...prev, title: e.target.value }));
                }}
                className="w-full border border-neutral-300 px-3 py-2.5 text-sm outline-none focus:border-neutral-900"
              />
            </div>

            <div>
              <label
                htmlFor="detail-description"
                className="mb-2 block text-sm font-medium"
              >
                Description
              </label>
              <textarea
                id="detail-description"
                rows={4}
                maxLength={5000}
                value={form.description}
                onChange={(e) => {
                  setDetailsSuccess("");
                  setForm((prev) => ({ ...prev, description: e.target.value }));
                }}
                placeholder="Add context or acceptance criteria..."
                className="w-full resize-y border border-neutral-300 px-3 py-2.5 text-sm outline-none focus:border-neutral-900"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="detail-priority"
                  className="mb-2 block text-sm font-medium"
                >
                  Priority
                </label>
                <select
                  id="detail-priority"
                  value={form.priority}
                  onChange={(e) => {
                    setDetailsSuccess("");
                    setForm((prev) => ({ ...prev, priority: e.target.value }));
                  }}
                  className="w-full border border-neutral-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-neutral-900"
                >
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {PRIORITY_LABELS[p]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label
                    htmlFor="detail-due-date"
                    className="block text-sm font-medium"
                  >
                    Due Date
                  </label>
                  {form.dueDate && (
                    <button
                      type="button"
                      onClick={() => {
                        setDetailsSuccess("");
                        setForm((prev) => ({ ...prev, dueDate: "" }));
                      }}
                      className="text-xs text-neutral-500 hover:text-neutral-900"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <input
                  id="detail-due-date"
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => {
                    setDetailsSuccess("");
                    setForm((prev) => ({ ...prev, dueDate: e.target.value }));
                  }}
                  className="w-full border border-neutral-300 px-3 py-2.5 text-sm outline-none focus:border-neutral-900"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-emerald-700">{detailsSuccess}</span>
              <Button type="submit" disabled={savingDetails}>
                {savingDetails ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>

          {/* Comments */}
          <div className="border border-neutral-200 bg-white p-6">
            <div className="flex items-center gap-2">
              <MessageSquare size={18} className="text-neutral-600" />
              <h2 className="text-lg font-semibold">
                Comments ({comments.length})
              </h2>
            </div>

            <form onSubmit={handleAddComment} className="mt-4 space-y-3">
              <textarea
                rows={3}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment..."
                className="w-full resize-y border border-neutral-300 px-3 py-2.5 text-sm outline-none focus:border-neutral-900"
              />
              <div className="flex justify-end">
                <Button
                  type="submit"
                  disabled={postingComment || !commentText.trim()}
                >
                  {postingComment ? "Posting..." : "Add Comment"}
                </Button>
              </div>
            </form>

            <div className="mt-5 divide-y divide-neutral-100">
              {comments.length === 0 ? (
                <p className="py-4 text-sm text-neutral-500">
                  No comments yet.
                </p>
              ) : (
                comments.map((comment) => (
                  <div key={comment.id} className="py-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-neutral-900">
                        {comment.author?.name || "Unknown"}
                      </span>
                      <span className="text-xs text-neutral-400">
                        {formatDateTime(comment.createdAt)}
                      </span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-neutral-700">
                      {comment.content}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Activity History */}
          <div className="border border-neutral-200 bg-white p-6">
            <div className="flex items-center gap-2">
              <History size={18} className="text-neutral-600" />
              <h2 className="text-lg font-semibold">Activity History</h2>
            </div>

            <div className="mt-4 divide-y divide-neutral-100">
              {history.length === 0 ? (
                <p className="py-4 text-sm text-neutral-500">
                  No history events recorded.
                </p>
              ) : (
                history.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center"
                  >
                    <p className="text-sm text-neutral-700">
                      {formatHistoryEvent(entry, memberNameById, commentById)}
                    </p>
                    <span className="text-xs text-neutral-400">
                      {formatDateTime(entry.createdAt)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right column: Status workflow, Assignees, Dependencies */}
        <div className="space-y-6">
          {/* Status transitions */}
          <div className="border border-neutral-200 bg-white p-5">
            <h2 className="font-semibold">Status</h2>
            <p className="mt-1 text-xs text-neutral-500">
              Current:{" "}
              <span className="font-medium text-neutral-800">
                {STATUS_LABELS[task.status]}
              </span>
            </p>

            {transitions.length === 0 ? (
              <p className="mt-3 text-xs text-neutral-500">
                No transitions available.
              </p>
            ) : (
              <div className="mt-4 flex flex-col gap-2">
                {transitions.map((nextStatus) => (
                  <Button
                    key={nextStatus}
                    variant={nextStatus === "BLOCKED" ? "danger" : "secondary"}
                    disabled={updatingStatus}
                    onClick={() => handleStatusTransition(nextStatus)}
                    className="w-full justify-between"
                  >
                    <span>
                      {task.status === "BLOCKED"
                        ? `Unblock → ${STATUS_LABELS[nextStatus]}`
                        : `Move to ${STATUS_LABELS[nextStatus]}`}
                    </span>
                  </Button>
                ))}
              </div>
            )}
          </div>

          {/* Assignees */}
          <form
            onSubmit={handleSaveAssignees}
            className="border border-neutral-200 bg-white p-5"
          >
            <div className="flex items-center gap-2">
              <Users size={17} className="text-neutral-600" />
              <h2 className="font-semibold">Assignees</h2>
            </div>

            {projectMembers.length === 0 ? (
              <p className="mt-3 text-xs text-neutral-500">
                No project members available to assign.
              </p>
            ) : (
              <>
                <div className="mt-4 max-h-56 space-y-2 overflow-y-auto border border-neutral-200 p-3">
                  {projectMembers.map((m) => (
                    <label
                      key={m.userId}
                      className="flex cursor-pointer items-center gap-2.5 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={selectedAssignees.includes(m.userId)}
                        onChange={() => toggleAssignee(m.userId)}
                      />
                      <span className="truncate font-medium">
                        {m.user?.name}
                      </span>
                    </label>
                  ))}
                </div>

                <div className="mt-4">
                  <Button
                    type="submit"
                    variant="secondary"
                    disabled={savingAssignees}
                    className="w-full"
                  >
                    {savingAssignees ? "Saving..." : "Update Assignees"}
                  </Button>
                </div>
              </>
            )}
          </form>

          {/* Dependencies */}
          <div className="border border-neutral-200 bg-white p-5">
            <div className="flex items-center gap-2">
              <Link2 size={17} className="text-neutral-600" />
              <h2 className="font-semibold">Dependencies</h2>
            </div>

            <form onSubmit={handleAddDependency} className="mt-4 space-y-2">
              <label
                htmlFor="add-blocker"
                className="block text-xs font-medium text-neutral-600"
              >
                Blocked By Task
              </label>
              <div className="flex gap-2">
                <select
                  id="add-blocker"
                  value={blockerId}
                  onChange={(e) => setBlockerId(e.target.value)}
                  disabled={savingDependency || availableBlockers.length === 0}
                  className="min-w-0 flex-1 border border-neutral-300 bg-white px-2.5 py-2 text-xs outline-none focus:border-neutral-900"
                >
                  <option value="">
                    {availableBlockers.length === 0
                      ? "No other project tasks"
                      : "Select blocking task..."}
                  </option>
                  {availableBlockers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} ({STATUS_LABELS[t.status]})
                    </option>
                  ))}
                </select>
                <Button
                  type="submit"
                  variant="secondary"
                  disabled={savingDependency || !blockerId}
                  className="px-3 py-2 text-xs"
                >
                  Add
                </Button>
              </div>
            </form>

            <div className="mt-4 space-y-2">
              <p className="text-xs font-medium uppercase tracking-wider text-neutral-400">
                Blocked By ({task.dependencies?.length ?? 0})
              </p>
              {task.dependencies?.length === 0 ? (
                <p className="text-xs text-neutral-500">No blockers.</p>
              ) : (
                <ul className="space-y-2">
                  {task.dependencies.map((dep) => (
                    <li
                      key={dep.id}
                      className="flex items-center justify-between gap-2 border border-neutral-200 px-3 py-2 text-xs"
                    >
                      <Link
                        to={`/tasks/${dep.blockedByTask.id}`}
                        className="truncate font-medium text-neutral-900 hover:underline"
                      >
                        {dep.blockedByTask.title}
                      </Link>
                      <div className="flex items-center gap-2">
                        <span
                          className={`border px-1.5 py-0.5 text-[11px] ${STATUS_STYLES[dep.blockedByTask.status]}`}
                        >
                          {STATUS_LABELS[dep.blockedByTask.status]}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleRemoveDependency(dep.blockedByTaskId)
                          }
                          disabled={savingDependency}
                          className="text-neutral-400 hover:text-red-600"
                          title="Remove dependency"
                        >
                          ×
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-4 space-y-2 border-t border-neutral-100 pt-4">
              <p className="text-xs font-medium uppercase tracking-wider text-neutral-400">
                Blocking ({task.blockedBy?.length ?? 0})
              </p>
              {task.blockedBy?.length === 0 ? (
                <p className="text-xs text-neutral-500">
                  No tasks blocked by this task.
                </p>
              ) : (
                <ul className="space-y-2">
                  {task.blockedBy.map((dep) => (
                    <li
                      key={dep.id}
                      className="flex items-center justify-between gap-2 border border-neutral-200 px-3 py-2 text-xs"
                    >
                      <Link
                        to={`/tasks/${dep.task.id}`}
                        className="truncate font-medium text-neutral-900 hover:underline"
                      >
                        {dep.task.title}
                      </Link>
                      <span
                        className={`border px-1.5 py-0.5 text-[11px] ${STATUS_STYLES[dep.task.status]}`}
                      >
                        {STATUS_LABELS[dep.task.status]}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TaskDetails;
