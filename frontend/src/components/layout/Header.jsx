import { useCallback, useEffect, useRef, useState } from "react";
import { Menu, LogOut, Bell, BellOff, ChevronRight } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { dismissAlert, getAlerts } from "../../api/alert.api";
import { formatDate } from "../../utils/taskHelpers";

const routeLabels = {
  "/": "Overview",
  "/projects": "Projects",
  "/tasks": "All Tasks",
  "/my-tasks": "My Tasks",
  "/alerts": "Overdue Alerts",
};

const Header = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [alerts, setAlerts] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dismissingId, setDismissingId] = useState("");
  const dropdownRef = useRef(null);

  // Generate breadcrumb labels from the current URL
  const getBreadcrumbs = () => {
    const pathname = location.pathname;

    if (pathname === "/") {
      return ["Overview"];
    }

    if (pathname === "/projects") {
      return ["Projects"];
    }

    if (pathname.startsWith("/projects/")) {
      return ["Projects", "Project Details"];
    }

    if (pathname === "/tasks") {
      return ["All Tasks"];
    }

    if (pathname.startsWith("/tasks/")) {
      return ["All Tasks", "Task Details"];
    }

    if (pathname === "/my-tasks") {
      return ["My Tasks"];
    }

    if (pathname === "/alerts") {
      return ["Overdue Alerts"];
    }

    return ["Workspace"];
  };

  const breadcrumbs = getBreadcrumbs();

  const loadAlerts = useCallback(async () => {
    if (!user) return;

    try {
      const res = await getAlerts();
      setAlerts(res.alerts ?? []);
    } catch {
      // Keep header resilient if alerts request fails.
    }
  }, [user]);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts, location.pathname]);

  useEffect(() => {
    const handleAlertsChanged = () => {
      loadAlerts();
    };

    window.addEventListener("taskflow:alerts-changed", handleAlertsChanged);

    return () => {
      window.removeEventListener(
        "taskflow:alerts-changed",
        handleAlertsChanged,
      );
    };
  }, [loadAlerts]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleDismiss = async (taskId) => {
    setDismissingId(taskId);

    try {
      await dismissAlert(taskId);

      setAlerts((prev) => prev.filter((item) => item.id !== taskId));

      window.dispatchEvent(new Event("taskflow:alerts-changed"));
    } finally {
      setDismissingId("");
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="flex h-16 items-center justify-between border-b border-neutral-200 bg-white px-4 sm:px-6">
      <button
        onClick={onMenuClick}
        className="p-2 text-neutral-600 hover:bg-neutral-100 lg:hidden"
        aria-label="Open navigation"
      >
        <Menu size={20} />
      </button>

      {/* Dynamic Breadcrumb */}
      <div className="hidden items-center gap-2 text-sm lg:flex">
        <span className="text-neutral-400">Workspace</span>

        {breadcrumbs.map((label, index) => (
          <div key={label} className="flex items-center gap-2">
            <ChevronRight size={14} className="text-neutral-400" />

            <span
              className={
                index === breadcrumbs.length - 1
                  ? "font-medium text-neutral-800"
                  : "text-neutral-500"
              }
            >
              {label}
            </span>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-4">
        {/* Overdue Alerts Badge & Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setDropdownOpen((prev) => !prev)}
            className="relative flex h-9 w-9 items-center justify-center border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
            aria-label="Overdue alerts"
            title="Overdue alerts"
          >
            <Bell size={18} />

            {alerts.length > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-semibold text-white">
                {alerts.length}
              </span>
            )}
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 z-50 mt-2 w-80 border border-neutral-200 bg-white shadow-lg sm:w-96">
              <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
                <span className="text-sm font-semibold">
                  Overdue Alerts ({alerts.length})
                </span>

                <Link
                  to="/alerts"
                  onClick={() => setDropdownOpen(false)}
                  className="text-xs font-medium text-neutral-600 hover:text-neutral-900 hover:underline"
                >
                  View all
                </Link>
              </div>

              <div className="max-h-80 divide-y divide-neutral-100 overflow-y-auto">
                {alerts.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-neutral-500">
                    No overdue alerts.
                  </p>
                ) : (
                  alerts.map((alert) => (
                    <div
                      key={alert.id}
                      className="flex items-start justify-between gap-3 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <Link
                          to={`/tasks/${alert.id}`}
                          onClick={() => setDropdownOpen(false)}
                          className="block truncate text-sm font-medium text-neutral-900 hover:underline"
                        >
                          {alert.title}
                        </Link>

                        <p className="mt-0.5 text-xs text-neutral-500">
                          {alert.project?.key} ·{" "}
                          <span className="text-red-600">
                            Due {formatDate(alert.dueDate)}
                          </span>
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDismiss(alert.id)}
                        disabled={dismissingId === alert.id}
                        title="Dismiss alert"
                        className="shrink-0 border border-neutral-200 p-1.5 text-neutral-500 hover:bg-neutral-50 hover:text-neutral-900"
                      >
                        <BellOff size={14} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="hidden text-right sm:block">
          <p className="text-sm font-medium text-neutral-900">{user?.name}</p>

          <p className="text-xs text-neutral-500">{user?.role}</p>
        </div>

        <div className="flex h-9 w-9 items-center justify-center border border-neutral-200 bg-neutral-100 text-sm font-medium">
          {user?.name?.charAt(0)?.toUpperCase() || "U"}
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-2 px-2 py-2 text-sm text-neutral-600 hover:text-red-600"
          title="Logout"
        >
          <LogOut size={18} />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
};

export default Header;
