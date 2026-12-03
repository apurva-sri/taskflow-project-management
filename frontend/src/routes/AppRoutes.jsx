import { Routes, Route } from "react-router-dom";

import Login from "../pages/Login";
import Register from "../pages/Register";
import Dashboard from "../pages/Dashboard";
import ProtectedRoute from "./ProtectedRoute";
import AppLayout from "../components/layout/AppLayout";
import Projects from "../pages/Projects";
import ProjectDetails from "../pages/ProjectDetails";
import TaskDetails from "../pages/TaskDetails";
import Tasks from "../pages/Tasks";
import MyTasks from "../pages/MyTasks";
import Alerts from "../pages/Alerts";
import Members from "../pages/Members";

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

const TasksWithLayout = () => (
  <AppLayout>
    <Tasks />
  </AppLayout>
);

const MyTasksWithLayout = () => (
  <AppLayout>
    <MyTasks />
  </AppLayout>
);

const AlertsWithLayout = () => (
  <AppLayout>
    <Alerts />
  </AppLayout>
);

const MembersWithLayout = () => (
  <AppLayout>
    <Members />
  </AppLayout>
);

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<DashboardWithLayout />} />
        <Route path="/projects" element={<ProjectsWithLayout />} />
        <Route
          path="/projects/:projectId"
          element={<ProjectDetailsWithLayout />}
        />
        <Route path="/tasks" element={<TasksWithLayout />} />
        <Route path="/tasks/:taskId" element={<TaskDetailsWithLayout />} />
        <Route path="/my-tasks" element={<MyTasksWithLayout />} />
        <Route path="/alerts" element={<AlertsWithLayout />} />
        <Route path="/members" element={<MembersWithLayout />} />
      </Route>

      <Route path="*" element={<div>404 - Page not found</div>} />
    </Routes>
  );
};

export default AppRoutes;
