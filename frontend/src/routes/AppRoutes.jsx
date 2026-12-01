import { Routes, Route } from "react-router-dom";

import Login from "../pages/Login";
import Dashboard from "../pages/Dashboard";
import ProtectedRoute from "./ProtectedRoute";
import AppLayout from "../components/layout/AppLayout";
import Projects from "../pages/Projects";
import ProjectDetails from "../pages/ProjectDetails";
import TaskDetails from "../pages/TaskDetails";

const DashboardWithLayout = () => (
  <AppLayout>
    <Dashboard />
  </AppLayout>
);

const ProjectsWithLayout = () => (
  <AppLayout>
    <Projects />
  </AppLayout>
);

const ProjectDetailsWithLayout = () => (
  <AppLayout>
    <ProjectDetails />
  </AppLayout>
);

const TaskDetailsWithLayout = () => (
  <AppLayout>
    <TaskDetails />
  </AppLayout>
);

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<DashboardWithLayout />} />
        <Route path="/projects" element={<ProjectsWithLayout />} />
        <Route
          path="/projects/:projectId"
          element={<ProjectDetailsWithLayout />}
        />
        <Route path="/tasks/:taskId" element={<TaskDetailsWithLayout />} />
      </Route>

      <Route path="*" element={<div>404 - Page not found</div>} />
    </Routes>
  );
};

export default AppRoutes;
