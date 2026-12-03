import { useCallback, useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  Bell,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  ListTodo,
  Users,
  X,
} from "lucide-react";

import { getAlerts } from "../../api/alert.api";
import { useAuth } from "../../context/AuthContext";

const navigation = [
  {
    name: "Dashboard",
    path: "/",
    icon: LayoutDashboard,
  },
  {
    name: "Projects",
    path: "/projects",
    icon: FolderKanban,
  },
  {
    name: "All Tasks",
    path: "/tasks",
    icon: ListChecks,
  },
  {
    name: "My Tasks",
    path: "/my-tasks",
    icon: ListTodo,
  },
  {
    name: "Overdue Alerts",
    path: "/alerts",
    icon: Bell,
    showBadge: true,
  },
  {
    name: "Members",
    path: "/members",
    icon: Users,
    managerOnly: true,
  },
];

const Sidebar = ({ mobileOpen, closeSidebar }) => {
  const location = useLocation();
  const { user } = useAuth();
  const [alertCount, setAlertCount] = useState(0);

  const loadAlertCount = useCallback(async () => {
    try {
      const res = await getAlerts();
      setAlertCount(res.count ?? res.alerts?.length ?? 0);
    } catch {
      // Keep sidebar resilient if alerts request fails transiently.
    }
  }, []);

  useEffect(() => {
    loadAlertCount();
  }, [loadAlertCount, location.pathname]);

  useEffect(() => {
    const handleAlertsChanged = () => {
      loadAlertCount();
    };
    window.addEventListener("taskflow:alerts-changed", handleAlertsChanged);
    return () => {
      window.removeEventListener(
        "taskflow:alerts-changed",
        handleAlertsChanged,
      );
    };
  }, [loadAlertCount]);
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={closeSidebar}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-neutral-200 bg-white transition-transform duration-200 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-neutral-200 px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center bg-neutral-900 text-white">
              T
            </div>

            <span className="text-lg font-semibold tracking-tight">
              TaskFlow
            </span>
          </div>

          <button
            onClick={closeSidebar}
            className="lg:hidden"
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-4">
          <p className="mb-3 px-3 text-xs font-medium uppercase tracking-wider text-neutral-400">
            Workspace
          </p>

          {navigation
            .filter((item) => !item.managerOnly || user?.role === "MANAGER")
            .map(({ name, path, icon: Icon, showBadge }) => (
            <NavLink
              key={path}
              to={path}
              onClick={closeSidebar}
              end={path === "/"}
              className={({ isActive }) =>
                `flex items-center justify-between gap-3 px-3 py-2.5 text-sm transition ${
                  isActive
                    ? "bg-neutral-100 font-medium text-neutral-900"
                    : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon size={18} />
                {name}
              </span>
              {showBadge && alertCount > 0 && (
                <span className="rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                  {alertCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-neutral-200 p-4">
          <p className="text-xs text-neutral-500">TaskFlow Workspace</p>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
