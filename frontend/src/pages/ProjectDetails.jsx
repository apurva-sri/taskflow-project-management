import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  LayoutGrid,
  List,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import {
  addProjectMember,
  getProjectById,
  removeProjectMember,
} from "../api/project.api";
import { getUsers } from "../api/user.api";
import {
  assignTaskUsers,
  changeTaskStatus,
  createTask,
  getProjectTasks,
} from "../api/task.api";
import Button from "../components/common/Button";
import Loader from "../components/common/Loader";
import Modal from "../components/common/Modal";
import {
  PRIORITY_LABELS,
  PRIORITY_OPTIONS,
  PRIORITY_STYLES,
  STATUS_LABELS,
  STATUS_OPTIONS,
  STATUS_STYLES,
  formatDate,
  getApiErrorMessage,
  getAvailableStatusTransitions,
  isTaskOverdue,
  toIsoDueDate,
} from "../utils/taskHelpers";

const initialTaskForm = {
  title: "",
  description: "",
  priority: "MEDIUM",
  dueDate: "",
  assigneeIds: [],
};

const ProjectDetails = () => {
  const { projectId } = useParams();
  const { user } = useAuth();
  const isManager = user?.role === "MANAGER";

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [allUsers, setAllUsers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  // Filters & view mode
  const [viewMode, setViewMode] = useState("board");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("");

  // Member management
  const [selectedUserId, setSelectedUserId] = useState("");
  const [memberSaving, setMemberSaving] = useState(false);
  const [memberError, setMemberError] = useState("");

  // Create task modal
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [taskForm, setTaskForm] = useState(initialTaskForm);
  const [creatingTask, setCreatingTask] = useState(false);
  const [taskFormError, setTaskFormError] = useState("");

  // Quick assign modal
  const [assigningTask, setAssigningTask] = useState(null);
  const [assignUserIds, setAssignUserIds] = useState([]);
  const [savingAssignees, setSavingAssignees] = useState(false);
  const [assignError, setAssignError] = useState("");

  const loadProjectData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const projectRes = await getProjectById(projectId);
      const loadedProject = projectRes.project;
      setProject(loadedProject);

      if (!loadedProject.isArchived) {
        const tasksRes = await getProjectTasks(projectId);
        setTasks(tasksRes.tasks ?? []);
      } else {
        setTasks([]);
      }

      if (isManager) {
        const usersRes = await getUsers();
        setAllUsers(usersRes.users ?? []);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load project details."));
    } finally {
      setLoading(false);
    }
  }, [projectId, isManager]);

  useEffect(() => {
    loadProjectData();
  }, [loadProjectData]);

  const refreshTasks = async () => {
    const tasksRes = await getProjectTasks(projectId);
    setTasks(tasksRes.tasks ?? []);
  };

  const refreshProject = async () => {
    const projectRes = await getProjectById(projectId);
    setProject(projectRes.project);
  };

  const members = useMemo(() => project?.members ?? [], [project?.members]);

  const availableUsersToAdd = useMemo(() => {
    const memberIds = new Set(members.map((m) => m.userId));
    return allUsers.filter((u) => !memberIds.has(u.id));
  }, [allUsers, members]);

  const filteredTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return tasks.filter((task) => {
      if (statusFilter && task.status !== statusFilter) return false;
      if (priorityFilter && task.priority !== priorityFilter) return false;
      if (
        assigneeFilter &&
        !task.assignees?.some((a) => a.userId === assigneeFilter)
      ) {
        return false;
      }
      if (query) {
        const matchesTitle = task.title.toLowerCase().includes(query);
        const matchesDesc = (task.description ?? "")
          .toLowerCase()
          .includes(query);
        if (!matchesTitle && !matchesDesc) return false;
      }
      return true;
    });
  }, [tasks, searchQuery, statusFilter, priorityFilter, assigneeFilter]);

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!selectedUserId) return;

    setMemberError("");
    setMemberSaving(true);

    try {
      await addProjectMember(projectId, selectedUserId);
      setSelectedUserId("");
      await refreshProject();
    } catch (err) {
      setMemberError(getApiErrorMessage(err, "Failed to add member."));
    } finally {
      setMemberSaving(false);
    }
  };

  const handleRemoveMember = async (member) => {
    const memberName = member.user?.name || "this member";
    const confirmed = window.confirm(
      `Remove ${memberName} from "${project.name}"? Their task assignments in this project will also be removed.`,
    );
    if (!confirmed) return;

    setMemberError("");
    setMemberSaving(true);

    try {
      await removeProjectMember(projectId, member.userId);
      await Promise.all([
        refreshProject(),
        !project.isArchived ? refreshTasks() : Promise.resolve(),
      ]);
      window.dispatchEvent(new Event("taskflow:alerts-changed"));
    } catch (err) {
      setMemberError(getApiErrorMessage(err, "Failed to remove member."));
    } finally {
      setMemberSaving(false);
    }
  };

  const openCreateTaskModal = () => {
    setTaskForm(initialTaskForm);
    setTaskFormError("");
    setCreateModalOpen(true);
  };

  const closeCreateTaskModal = () => {
    if (creatingTask) return;
    setCreateModalOpen(false);
    setTaskForm(initialTaskForm);
    setTaskFormError("");
  };

  const toggleCreateAssignee = (userId) => {
    setTaskForm((prev) => ({
      ...prev,
      assigneeIds: prev.assigneeIds.includes(userId)
        ? prev.assigneeIds.filter((id) => id !== userId)
        : [...prev.assigneeIds, userId],
    }));
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    setTaskFormError("");
    setCreatingTask(true);

    try {
      const payload = {
        title: taskForm.title.trim(),
        description: taskForm.description.trim(),
        priority: taskForm.priority,
        dueDate: toIsoDueDate(taskForm.dueDate),
      };

      const res = await createTask(projectId, payload);
      const createdTask = res.task;

      if (taskForm.assigneeIds.length > 0 && createdTask?.id) {
        await assignTaskUsers(createdTask.id, taskForm.assigneeIds);
      }

      setCreateModalOpen(false);
      setTaskForm(initialTaskForm);
      await refreshTasks();
    } catch (err) {
      setTaskFormError(getApiErrorMessage(err, "Unable to create task."));
    } finally {
      setCreatingTask(false);
    }
  };

  const handleQuickStatusChange = async (taskId, nextStatus) => {
    if (!nextStatus) return;
    setActionError("");

    try {
      await changeTaskStatus(taskId, nextStatus);
      await refreshTasks();
      window.dispatchEvent(new Event("taskflow:alerts-changed"));
    } catch (err) {
      setActionError(getApiErrorMessage(err, "Unable to update task status."));
    }
  };

  const openAssignModal = (task) => {
    setAssigningTask(task);
    setAssignUserIds((task.assignees ?? []).map((a) => a.userId));
    setAssignError("");
  };

  const closeAssignModal = () => {
    if (savingAssignees) return;
    setAssigningTask(null);
    setAssignUserIds([]);
    setAssignError("");
  };

  const toggleQuickAssignee = (userId) => {
    setAssignUserIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId],
    );
  };

  const handleSaveAssignees = async (e) => {
    e.preventDefault();
    if (!assigningTask) return;

    setAssignError("");
    setSavingAssignees(true);

    try {
      await assignTaskUsers(assigningTask.id, assignUserIds);
      setAssigningTask(null);
      await refreshTasks();
      window.dispatchEvent(new Event("taskflow:alerts-changed"));
    } catch (err) {
      setAssignError(getApiErrorMessage(err, "Unable to update assignees."));
    } finally {
      setSavingAssignees(false);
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

  if (!project) return null;

  return (
    <div className="space-y-6">
      {/* Breadcrumb + Header */}
      <div>
        <Link
          to="/projects"
          className="inline-flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-900"
        >
          <ArrowLeft size={16} />
          Back to Projects
        </Link>

        <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="border border-neutral-200 bg-white px-2 py-0.5 text-xs font-medium tracking-wide text-neutral-600">
                {project.key}
              </span>
              {project.isArchived && (
                <span className="border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                  Archived
                </span>
              )}
            </div>

            <h1 className="mt-2 text-2xl font-semibold tracking-tight">
              {project.name}
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-neutral-500">
              {project.description || "No description provided."}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-neutral-500">
              {project.owner && (
                <span>
                  Owner:{" "}
                  <strong className="font-medium text-neutral-800">
                    {project.owner.name}
                  </strong>{" "}
                  ({project.owner.email})
                </span>
              )}
              <span>
                {members.length} {members.length === 1 ? "member" : "members"}
              </span>
            </div>
          </div>

          {!project.isArchived && (
            <Button onClick={openCreateTaskModal}>
              <Plus size={18} />
              New Task
            </Button>
          )}
        </div>
      </div>

      {project.isArchived && (
        <div className="border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          This project is archived. Restore it from the Projects page to view or
          manage its tasks.
        </div>
      )}

      {actionError && (
        <div className="flex items-center justify-between border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <span>{actionError}</span>
          <button
            onClick={() => setActionError("")}
            className="text-xs font-medium underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main layout: Task Board / List + Project Members sidebar */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-4">
        {/* Tasks section */}
        <div className="space-y-4 xl:col-span-3">
          {/* Toolbar: View toggle + Filters */}
          <div className="border border-neutral-200 bg-white p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative flex-1">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tasks by title or description..."
                  className="w-full border border-neutral-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-neutral-900"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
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
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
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
                  value={assigneeFilter}
                  onChange={(e) => setAssigneeFilter(e.target.value)}
                  className="border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-900"
                >
                  <option value="">All Assignees</option>
                  {members.map((m) => (
                    <option key={m.userId} value={m.userId}>
                      {m.user?.name}
                    </option>
                  ))}
                </select>

                <div className="flex border border-neutral-300">
                  <button
                    type="button"
                    onClick={() => setViewMode("board")}
                    title="Board view"
                    className={`flex items-center gap-1.5 px-3 py-2 text-sm ${
                      viewMode === "board"
                        ? "bg-neutral-900 text-white"
                        : "bg-white text-neutral-600 hover:bg-neutral-50"
                    }`}
                  >
                    <LayoutGrid size={15} />
                    Board
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    title="List view"
                    className={`flex items-center gap-1.5 border-l border-neutral-300 px-3 py-2 text-sm ${
                      viewMode === "list"
                        ? "bg-neutral-900 text-white"
                        : "bg-white text-neutral-600 hover:bg-neutral-50"
                    }`}
                  >
                    <List size={15} />
                    List
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Empty state */}
          {!project.isArchived && filteredTasks.length === 0 ? (
            <div className="border border-neutral-200 bg-white px-6 py-16 text-center">
              <p className="font-medium">
                {tasks.length === 0 ? "No tasks yet" : "No matching tasks"}
              </p>
              <p className="mt-2 text-sm text-neutral-500">
                {tasks.length === 0
                  ? "Create the first task in this project to get started."
                  : "Try adjusting your search or filter criteria."}
              </p>
              {tasks.length === 0 && (
                <div className="mt-5">
                  <Button onClick={openCreateTaskModal}>
                    <Plus size={18} />
                    Create Task
                  </Button>
                </div>
              )}
            </div>
          ) : viewMode === "board" ? (
            /* Kanban Task Board */
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
              {STATUS_OPTIONS.map((status) => {
                const columnTasks = filteredTasks.filter(
                  (t) => t.status === status,
                );

                return (
                  <div
                    key={status}
                    className="flex flex-col border border-neutral-200 bg-neutral-50/70"
                  >
                    <div className="flex items-center justify-between border-b border-neutral-200 bg-white px-3 py-2.5">
                      <span
                        className={`border px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[status]}`}
                      >
                        {STATUS_LABELS[status]}
                      </span>
                      <span className="text-xs font-medium text-neutral-500">
                        {columnTasks.length}
                      </span>
                    </div>

                    <div className="flex-1 space-y-3 p-3">
                      {columnTasks.length === 0 ? (
                        <p className="py-6 text-center text-xs text-neutral-400">
                          No tasks
                        </p>
                      ) : (
                        columnTasks.map((task) => {
                          const overdue = isTaskOverdue(task);
                          const transitions =
                            getAvailableStatusTransitions(task);

                          return (
                            <div
                              key={task.id}
                              className="space-y-3 border border-neutral-200 bg-white p-3.5 transition hover:border-neutral-300"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <Link
                                  to={`/tasks/${task.id}`}
                                  className="text-sm font-medium leading-snug text-neutral-900 hover:underline"
                                >
                                  {task.title}
                                </Link>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`border px-2 py-0.5 text-xs font-medium ${PRIORITY_STYLES[task.priority]}`}
                                >
                                  {PRIORITY_LABELS[task.priority]}
                                </span>

                                {overdue && (
                                  <span className="border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">
                                    Overdue
                                  </span>
                                )}
                              </div>

                              {task.dueDate && (
                                <div
                                  className={`flex items-center gap-1.5 text-xs ${
                                    overdue
                                      ? "text-red-600"
                                      : "text-neutral-500"
                                  }`}
                                >
                                  <Calendar size={13} />
                                  {formatDate(task.dueDate)}
                                </div>
                              )}

                              <div className="flex items-center justify-between gap-2 border-t border-neutral-100 pt-2.5">
                                <button
                                  type="button"
                                  onClick={() => openAssignModal(task)}
                                  className="text-left text-xs text-neutral-500 hover:text-neutral-900"
                                >
                                  {task.assignees?.length > 0
                                    ? task.assignees
                                        .map((a) => a.user?.name)
                                        .join(", ")
                                    : "Unassigned"}
                                </button>
                              </div>

                              {transitions.length > 0 && (
                                <select
                                  aria-label={`Move ${task.title} status`}
                                  value=""
                                  onChange={(e) =>
                                    handleQuickStatusChange(
                                      task.id,
                                      e.target.value,
                                    )
                                  }
                                  className="w-full border border-neutral-200 bg-neutral-50 px-2 py-1.5 text-xs text-neutral-700 outline-none focus:border-neutral-900"
                                >
                                  <option value="">Move status...</option>
                                  {transitions.map((nextStatus) => (
                                    <option key={nextStatus} value={nextStatus}>
                                      {task.status === "BLOCKED"
                                        ? `Unblock (${STATUS_LABELS[nextStatus]})`
                                        : `→ ${STATUS_LABELS[nextStatus]}`}
                                    </option>
                                  ))}
                                </select>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* Project Task List Table */
            <div className="overflow-x-auto border border-neutral-200 bg-white">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 bg-neutral-50 text-xs font-medium uppercase tracking-wider text-neutral-500">
                    <th className="px-4 py-3">Task</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Due Date</th>
                    <th className="px-4 py-3">Assignees</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {filteredTasks.map((task) => {
                    const overdue = isTaskOverdue(task);
                    const transitions = getAvailableStatusTransitions(task);

                    return (
                      <tr key={task.id} className="hover:bg-neutral-50/60">
                        <td className="px-4 py-3.5">
                          <Link
                            to={`/tasks/${task.id}`}
                            className="font-medium text-neutral-900 hover:underline"
                          >
                            {task.title}
                          </Link>
                          {task.dependencies?.length > 0 && (
                            <p className="mt-1 text-xs text-neutral-500">
                              Blocked by {task.dependencies.length}{" "}
                              {task.dependencies.length === 1
                                ? "task"
                                : "tasks"}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="flex flex-col gap-1.5">
                            <span
                              className={`inline-block w-fit border px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[task.status]}`}
                            >
                              {STATUS_LABELS[task.status]}
                            </span>
                            {transitions.length > 0 && (
                              <select
                                aria-label={`Change status for ${task.title}`}
                                value=""
                                onChange={(e) =>
                                  handleQuickStatusChange(
                                    task.id,
                                    e.target.value,
                                  )
                                }
                                className="w-fit border border-neutral-200 bg-white px-2 py-1 text-xs text-neutral-600 outline-none focus:border-neutral-900"
                              >
                                <option value="">Change...</option>
                                {transitions.map((nextStatus) => (
                                  <option key={nextStatus} value={nextStatus}>
                                    {task.status === "BLOCKED"
                                      ? `Unblock (${STATUS_LABELS[nextStatus]})`
                                      : STATUS_LABELS[nextStatus]}
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-block border px-2 py-0.5 text-xs font-medium ${PRIORITY_STYLES[task.priority]}`}
                          >
                            {PRIORITY_LABELS[task.priority]}
                          </span>
                        </td>

                        <td className="px-4 py-3.5">
                          <span
                            className={
                              overdue
                                ? "font-medium text-red-600"
                                : "text-neutral-600"
                            }
                          >
                            {formatDate(task.dueDate)}
                          </span>
                        </td>

                        <td className="px-4 py-3.5">
                          <button
                            type="button"
                            onClick={() => openAssignModal(task)}
                            className="text-left text-xs text-neutral-700 hover:underline"
                          >
                            {task.assignees?.length > 0
                              ? task.assignees
                                  .map((a) => a.user?.name)
                                  .join(", ")
                              : "Assign members"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Project Members Panel */}
        <div className="space-y-4">
          <div className="border border-neutral-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users size={18} className="text-neutral-600" />
                <h2 className="font-semibold">Project Members</h2>
              </div>
              <span className="text-xs text-neutral-500">{members.length}</span>
            </div>

            {isManager && (
              <form onSubmit={handleAddMember} className="mt-4 space-y-2">
                <label
                  htmlFor="add-member-select"
                  className="block text-xs font-medium text-neutral-600"
                >
                  Add Member
                </label>
                <div className="flex gap-2">
                  <select
                    id="add-member-select"
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                    disabled={memberSaving || availableUsersToAdd.length === 0}
                    className="min-w-0 flex-1 border border-neutral-300 bg-white px-2.5 py-2 text-sm outline-none focus:border-neutral-900"
                  >
                    <option value="">
                      {availableUsersToAdd.length === 0
                        ? "All users added"
                        : "Select a user..."}
                    </option>
                    {availableUsersToAdd.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.role})
                      </option>
                    ))}
                  </select>

                  <Button
                    type="submit"
                    disabled={memberSaving || !selectedUserId}
                    className="px-3 py-2"
                  >
                    <UserPlus size={16} />
                  </Button>
                </div>
              </form>
            )}

            {memberError && (
              <div className="mt-3 border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
                {memberError}
              </div>
            )}

            <div className="mt-4 divide-y divide-neutral-100">
              {members.length === 0 ? (
                <p className="py-4 text-sm text-neutral-500">
                  No members in this project yet.
                </p>
              ) : (
                members.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between gap-2 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-neutral-900">
                        {member.user?.name}
                        {member.userId === project.ownerId && (
                          <span className="ml-2 text-xs font-normal text-neutral-400">
                            (Owner)
                          </span>
                        )}
                      </p>
                      <p className="truncate text-xs text-neutral-500">
                        {member.user?.email}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="border border-neutral-200 px-2 py-0.5 text-[11px] font-medium text-neutral-600">
                        {member.user?.role}
                      </span>

                      {isManager && member.userId !== project.ownerId && (
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(member)}
                          disabled={memberSaving}
                          title="Remove member"
                          className="border border-neutral-200 p-1.5 text-neutral-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Create Task Modal */}
      <Modal
        open={createModalOpen}
        title="Create Task"
        subtitle={`Add a new task to ${project.name}.`}
        onClose={closeCreateTaskModal}
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div>
            <label
              htmlFor="task-title"
              className="mb-2 block text-sm font-medium"
            >
              Title
            </label>
            <input
              id="task-title"
              type="text"
              required
              minLength={2}
              maxLength={200}
              value={taskForm.title}
              onChange={(e) =>
                setTaskForm((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder="e.g. Design landing page wireframe"
              className="w-full border border-neutral-300 px-3 py-2.5 text-sm outline-none focus:border-neutral-900"
            />
          </div>

          <div>
            <label
              htmlFor="task-description"
              className="mb-2 block text-sm font-medium"
            >
              Description
            </label>
            <textarea
              id="task-description"
              rows={3}
              maxLength={5000}
              value={taskForm.description}
              onChange={(e) =>
                setTaskForm((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              placeholder="Describe the task requirements..."
              className="w-full resize-y border border-neutral-300 px-3 py-2.5 text-sm outline-none focus:border-neutral-900"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="task-priority"
                className="mb-2 block text-sm font-medium"
              >
                Priority
              </label>
              <select
                id="task-priority"
                value={taskForm.priority}
                onChange={(e) =>
                  setTaskForm((prev) => ({ ...prev, priority: e.target.value }))
                }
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
              <label
                htmlFor="task-due-date"
                className="mb-2 block text-sm font-medium"
              >
                Due Date
              </label>
              <input
                id="task-due-date"
                type="date"
                value={taskForm.dueDate}
                onChange={(e) =>
                  setTaskForm((prev) => ({ ...prev, dueDate: e.target.value }))
                }
                className="w-full border border-neutral-300 px-3 py-2.5 text-sm outline-none focus:border-neutral-900"
              />
            </div>
          </div>

          <div>
            <p className="mb-2 block text-sm font-medium">Assignees</p>
            {members.length === 0 ? (
              <p className="text-xs text-neutral-500">
                Add project members first to assign tasks.
              </p>
            ) : (
              <div className="max-h-36 space-y-1.5 overflow-y-auto border border-neutral-200 p-3">
                {members.map((m) => (
                  <label
                    key={m.userId}
                    className="flex cursor-pointer items-center gap-2.5 text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={taskForm.assigneeIds.includes(m.userId)}
                      onChange={() => toggleCreateAssignee(m.userId)}
                    />
                    <span>{m.user?.name}</span>
                    <span className="text-xs text-neutral-400">
                      ({m.user?.email})
                    </span>
                  </label>
                ))}
              </div>
            )}
          </div>

          {taskFormError && (
            <div className="border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {taskFormError}
            </div>
          )}

          <div className="flex justify-end gap-3 border-t border-neutral-200 pt-4">
            <Button
              variant="secondary"
              onClick={closeCreateTaskModal}
              disabled={creatingTask}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={creatingTask}>
              {creatingTask ? "Creating..." : "Create Task"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Quick Assignees Modal */}
      <Modal
        open={Boolean(assigningTask)}
        title="Assign Members"
        subtitle={assigningTask?.title}
        onClose={closeAssignModal}
      >
        <form onSubmit={handleSaveAssignees} className="space-y-4">
          {members.length === 0 ? (
            <p className="text-sm text-neutral-500">
              This project has no members yet.
            </p>
          ) : (
            <div className="max-h-60 space-y-2 overflow-y-auto border border-neutral-200 p-3">
              {members.map((m) => (
                <label
                  key={m.userId}
                  className="flex cursor-pointer items-center gap-2.5 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={assignUserIds.includes(m.userId)}
                    onChange={() => toggleQuickAssignee(m.userId)}
                  />
                  <span className="font-medium">{m.user?.name}</span>
                  <span className="text-xs text-neutral-500">
                    ({m.user?.email})
                  </span>
                </label>
              ))}
            </div>
          )}

          {assignError && (
            <div className="border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {assignError}
            </div>
          )}

          <div className="flex justify-end gap-3 border-t border-neutral-200 pt-4">
            <Button
              variant="secondary"
              onClick={closeAssignModal}
              disabled={savingAssignees}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={savingAssignees}>
              {savingAssignees ? "Saving..." : "Save Assignees"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ProjectDetails;
