import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, BellOff, CheckCircle2 } from "lucide-react";

import { dismissAlert, getAlerts } from "../api/alert.api";
import Button from "../components/common/Button";
import Loader from "../components/common/Loader";
import {
  PRIORITY_LABELS,
  PRIORITY_STYLES,
  STATUS_LABELS,
  STATUS_STYLES,
  formatDate,
  getApiErrorMessage,
} from "../utils/taskHelpers";

const Alerts = () => {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dismissingId, setDismissingId] = useState("");

  const fetchAlerts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const res = await getAlerts();
      setAlerts(res.alerts ?? []);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load overdue alerts."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAlerts();

    const handleRefresh = () => {
      fetchAlerts();
    };
    window.addEventListener("taskflow:alerts-changed", handleRefresh);
    return () => {
      window.removeEventListener("taskflow:alerts-changed", handleRefresh);
    };
  }, [fetchAlerts]);

  const handleDismiss = async (taskId) => {
    setError("");
    setDismissingId(taskId);

    try {
      await dismissAlert(taskId);
      setAlerts((prev) => prev.filter((item) => item.id !== taskId));
      window.dispatchEvent(new Event("taskflow:alerts-changed"));
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to dismiss alert."));
    } finally {
      setDismissingId("");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Overdue Alerts
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Incomplete tasks assigned to you that are past their due date.
          Dismissed alerts reappear if the task&apos;s due date changes.
        </p>
      </div>

      {error && (
        <div className="border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <Loader />
      ) : alerts.length === 0 ? (
        <div className="border border-neutral-200 bg-white px-6 py-16 text-center">
          <CheckCircle2 size={36} className="mx-auto text-emerald-600" />
          <h2 className="mt-4 font-medium">No active overdue alerts</h2>
          <p className="mt-2 text-sm text-neutral-500">
            You have no undismissed overdue tasks assigned to you.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className="flex flex-col justify-between gap-4 border border-red-200 bg-white p-5 sm:flex-row sm:items-center"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <AlertCircle size={16} className="text-red-600" />
                  {alert.project && (
                    <Link
                      to={`/projects/${alert.project.id}`}
                      className="border border-neutral-200 px-2 py-0.5 text-xs font-medium text-neutral-600 hover:underline"
                    >
                      {alert.project.key} — {alert.project.name}
                    </Link>
                  )}
                  <span
                    className={`border px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[alert.status]}`}
                  >
                    {STATUS_LABELS[alert.status]}
                  </span>
                  <span
                    className={`border px-2 py-0.5 text-xs font-medium ${PRIORITY_STYLES[alert.priority]}`}
                  >
                    {PRIORITY_LABELS[alert.priority]}
                  </span>
                </div>

                <div>
                  <Link
                    to={`/tasks/${alert.id}`}
                    className="text-base font-semibold text-neutral-900 hover:underline"
                  >
                    {alert.title}
                  </Link>
                </div>

                <p className="text-xs font-medium text-red-600">
                  Due {formatDate(alert.dueDate)}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  to={`/tasks/${alert.id}`}
                  className="border border-neutral-300 bg-white px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
                >
                  View Task
                </Link>
                <Button
                  variant="secondary"
                  disabled={dismissingId === alert.id}
                  onClick={() => handleDismiss(alert.id)}
                  className="py-2"
                >
                  <BellOff size={15} />
                  {dismissingId === alert.id ? "Dismissing..." : "Dismiss"}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Alerts;
