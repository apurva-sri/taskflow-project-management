import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, FolderKanban, Pencil, Archive, RotateCcw } from "lucide-react";

import { useAuth } from "../context/AuthContext";

import {
  getProjects,
  createProject,
  updateProject,
  archiveProject,
  restoreProject,
} from "../api/project.api";

import Button from "../components/common/Button";
import { extractAuthError } from "../utils/authErrors";

const initialForm = {
  key: "",
  name: "",
  description: "",
};

const Projects = () => {
  const { user } = useAuth();

  const isManager = user?.role === "MANAGER";

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showArchived, setShowArchived] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);

  const [formData, setFormData] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const fetchProjects = async (archived = showArchived) => {
    setLoading(true);
    setError("");

    try {
      const response = await getProjects(archived);

      setProjects(response.projects ?? []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load projects.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects(showArchived);
  }, [showArchived]);

  const openCreateModal = () => {
    setEditingProject(null);
    setFormData(initialForm);
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (project) => {
    setEditingProject(project);

    setFormData({
      key: project.key ?? "",
      name: project.name ?? "",
      description: project.description ?? "",
    });

    setFormError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingProject(null);
    setFormData(initialForm);
    setFormError("");
  };

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setFormError("");
    setSaving(true);

    try {
      const payload = {
        key: formData.key.trim().toUpperCase(),
        name: formData.name.trim(),
        description: formData.description.trim(),
      };

      if (editingProject) {
        await updateProject(editingProject.id, payload);
      } else {
        await createProject(payload);
      }

      setModalOpen(false);
      setEditingProject(null);
      setFormData(initialForm);

      await fetchProjects();
    } catch (err) {
      setFormError(extractAuthError(err, "Unable to save project."));
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (project) => {
    const confirmed = window.confirm(`Archive "${project.name}"?`);

    if (!confirmed) return;

    try {
      await archiveProject(project.id);
      await fetchProjects();
    } catch (err) {
      window.alert(err.response?.data?.message || "Unable to archive project.");
    }
  };

  const handleRestore = async (project) => {
    try {
      await restoreProject(project.id);
      await fetchProjects();
    } catch (err) {
      window.alert(err.response?.data?.message || "Unable to restore project.");
    }
  };

  const filteredProjects = projects.filter((project) =>
    showArchived ? project.isArchived : !project.isArchived,
  );

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-900" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>

          <p className="mt-2 text-sm text-neutral-500">
            Manage and organize your projects.
          </p>
        </div>

        {isManager && (
          <Button onClick={openCreateModal}>
            <Plus size={18} />
            New Project
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-neutral-500">
          {filteredProjects.length}{" "}
          {filteredProjects.length === 1 ? "project" : "projects"}
        </div>

        {isManager && (
          <button
            onClick={() => setShowArchived((prev) => !prev)}
            className="border border-neutral-200 bg-white px-3 py-2 text-sm hover:bg-neutral-50"
          >
            {showArchived ? "View Active Projects" : "View Archived"}
          </button>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Project cards */}
      {filteredProjects.length === 0 ? (
        <div className="border border-neutral-200 bg-white px-6 py-16 text-center">
          <FolderKanban size={36} className="mx-auto text-neutral-400" />

          <h2 className="mt-4 font-medium">
            {showArchived ? "No archived projects" : "No projects yet"}
          </h2>

          <p className="mt-2 text-sm text-neutral-500">
            {showArchived
              ? "Archived projects will appear here."
              : isManager
                ? "Create your first project to get started."
                : "Projects assigned to you will appear here."}
          </p>

          {isManager && !showArchived && (
            <div className="mt-5">
              <Button onClick={openCreateModal}>
                <Plus size={18} />
                Create Project
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredProjects.map((project) => (
            <div
              key={project.id}
              className="flex flex-col border border-neutral-200 bg-white p-5 transition hover:border-neutral-300"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-10 w-10 items-center justify-center border border-neutral-200 bg-neutral-50">
                  <FolderKanban size={20} />
                </div>

                {project.isArchived && (
                  <span className="border border-neutral-200 px-2 py-1 text-xs text-neutral-500">
                    Archived
                  </span>
                )}
              </div>

              <div className="mt-4">
                <div className="text-xs font-medium tracking-wide text-neutral-500">
                  {project.key}
                </div>

                <Link
                  to={`/projects/${project.id}`}
                  className="mt-1 block text-lg font-semibold hover:underline"
                >
                  {project.name}
                </Link>

                <p className="mt-2 min-h-10 text-sm leading-6 text-neutral-500">
                  {project.description || "No description provided."}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-neutral-100 pt-4">
                <div className="flex items-center gap-3 text-xs text-neutral-500">
                  <span>
                    {project.members?.length != null
                      ? `${project.members.length} members`
                      : ""}
                  </span>
                  <Link
                    to={`/projects/${project.id}`}
                    className="font-medium text-neutral-900 hover:underline"
                  >
                    Open →
                  </Link>
                </div>

                {isManager && (
                  <div className="flex items-center gap-2">
                    {!project.isArchived && (
                      <>
                        <button
                          onClick={() => openEditModal(project)}
                          title="Edit project"
                          className="border border-neutral-200 p-2 hover:bg-neutral-50"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          onClick={() => handleArchive(project)}
                          title="Archive project"
                          className="border border-neutral-200 p-2 hover:bg-neutral-50"
                        >
                          <Archive size={16} />
                        </button>
                      </>
                    )}

                    {project.isArchived && (
                      <button
                        onClick={() => handleRestore(project)}
                        title="Restore project"
                        className="border border-neutral-200 p-2 hover:bg-neutral-50"
                      >
                        <RotateCcw size={16} />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto border border-neutral-200 bg-white p-6 shadow-xl">
            <div className="mb-6">
              <h2 className="text-xl font-semibold">
                {editingProject ? "Edit Project" : "Create Project"}
              </h2>

              <p className="mt-1 text-sm text-neutral-500">
                {editingProject
                  ? "Update project details."
                  : "Add a new project to your workspace."}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="key" className="mb-2 block text-sm font-medium">
                  Project Key
                </label>

                <input
                  id="key"
                  name="key"
                  required
                  maxLength={10}
                  value={formData.key}
                  onChange={handleChange}
                  placeholder="e.g. WEB"
                  className="w-full border border-neutral-300 px-3 py-2.5 uppercase outline-none focus:border-neutral-900"
                />

                <p className="mt-1 text-xs text-neutral-500">
                  Short identifier for this project.
                </p>
              </div>

              <div>
                <label
                  htmlFor="name"
                  className="mb-2 block text-sm font-medium"
                >
                  Project Name
                </label>

                <input
                  id="name"
                  name="name"
                  required
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Website Redesign"
                  className="w-full border border-neutral-300 px-3 py-2.5 outline-none focus:border-neutral-900"
                />
              </div>

              <div>
                <label
                  htmlFor="description"
                  className="mb-2 block text-sm font-medium"
                >
                  Description
                </label>

                <textarea
                  id="description"
                  name="description"
                  rows={4}
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Describe the project..."
                  className="w-full resize-y border border-neutral-300 px-3 py-2.5 outline-none focus:border-neutral-900"
                />
              </div>

              {formError && (
                <div className="border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-3 border-t border-neutral-200 pt-4">
                <Button
                  variant="secondary"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </Button>

                <Button type="submit" disabled={saving}>
                  {saving
                    ? "Saving..."
                    : editingProject
                      ? "Save Changes"
                      : "Create Project"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Projects;
