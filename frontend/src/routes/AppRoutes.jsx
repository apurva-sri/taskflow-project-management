import { Routes, Route } from "react-router-dom";

import Login from "../pages/Login";
import Dashboard from "../pages/Dashboard";
import ProtectedRoute from "./ProtectedRoute";
import AppLayout from "../components/layout/AppLayout";
import Projects from "../pages/Projects";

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

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<DashboardWithLayout />} />
        <Route path="/projects" element={<ProjectsWithLayout />} />
      </Route>

      <Route path="*" element={<div>404 - Page not found</div>} />
    </Routes>
  );
};

export default AppRoutes;
