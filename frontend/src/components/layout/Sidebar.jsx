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
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-zinc-200 bg-white transition-transform duration-200 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-zinc-200 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-zinc-900 text-sm font-semibold text-white">
              T
            </div>

            <span className="text-base font-semibold tracking-tight text-zinc-900">
              TaskFlow
            </span>
          </div>

          <button
            onClick={closeSidebar}
            className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 lg:hidden"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          <p className="mb-2 px-3 pt-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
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
                  `relative flex items-center justify-between gap-3 rounded-md px-3 py-2 text-sm transition duration-150 ${
                    isActive
                      ? "bg-zinc-100 font-medium text-zinc-950"
                      : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r bg-blue-600" />
                    )}
                    <span className="flex items-center gap-3">
                      <Icon
                        size={17}
                        className={isActive ? "text-blue-600" : "text-zinc-400"}
                      />
                      {name}
                    </span>
                    {showBadge && alertCount > 0 && (
                      <span className="rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-white">
                        {alertCount}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            ))}
        </nav>

        <div className="border-t border-zinc-200 px-4 py-3.5">
          <p className="text-xs font-medium text-zinc-500">TaskFlow Workspace</p>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
