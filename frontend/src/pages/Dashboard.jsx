import { useEffect, useState } from "react";
import { Clock3, AlertCircle, CalendarDays, CheckCircle2 } from "lucide-react";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

import { getDashboardData } from "../api/dashboard.api";

const STATUS_CHART_COLORS = {
  BACKLOG: "#64748b",
  IN_PROGRESS: "#2563eb",
  IN_REVIEW: "#d97706",
  DONE: "#059669",
  BLOCKED: "#dc2626",
};

const statusLabels = {
  BACKLOG: "Backlog",
  IN_PROGRESS: "In Progress",
  IN_REVIEW: "In Review",
  DONE: "Done",
  BLOCKED: "Blocked",
};

const statConfig = [
  {
    key: "openTasks",
    label: "Open Tasks",
    icon: Clock3,
    iconClass: "text-blue-600",
  },
  {
    key: "overdueTasks",
    label: "Overdue",
    icon: AlertCircle,
    iconClass: "text-red-600",
  },
  {
    key: "dueThisWeek",
    label: "Due This Week",
    icon: CalendarDays,
    iconClass: "text-amber-600",
  },
  {
    key: "completedThisWeek",
    label: "Completed This Week",
    icon: CheckCircle2,
    iconClass: "text-emerald-600",
  },
];

const formatWeek = (dateString) => {
  const date = new Date(dateString);

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });
};

const Dashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const response = await getDashboardData();

        setDashboard(response.dashboard);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load dashboard.");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-900" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    );
  }

  if (!dashboard) return null;

  const summary = dashboard.summary ?? {};

  // Object -> array for Recharts
  const statusData = Object.entries(dashboard.statusBreakdown ?? {}).map(
    ([status, count]) => ({
      rawStatus: status,
      status: statusLabels[status] ?? status,
      count,
    }),
  );

  const assigneeData = Object.entries(dashboard.assigneeBreakdown ?? {}).map(
    ([name, count]) => ({
      name,
      count,
    }),
  );

  const maxAssigneeCount = Math.max(
    1,
    ...assigneeData.map((member) => member.count),
  );

  // Transform backend completion trend into chart-friendly data.
  const trendData = (dashboard.completionTrend ?? []).map((week) => ({
    week: formatWeek(week.weekStart),
    completed: week.completed,
  }));

  return (
    <div className="space-y-8">
      {/* Heading */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Dashboard
        </h1>

        <p className="mt-1.5 text-sm text-zinc-500">
          Overview of your workspace and task progress.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statConfig.map(({ key, label, icon: Icon, iconClass }) => (
          <div
            key={key}
            className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm transition duration-150 hover:border-zinc-300"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-zinc-500">{label}</p>

              <div className="flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 bg-zinc-50">
                <Icon size={16} className={iconClass} />
              </div>
            </div>

            <p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums text-zinc-900">
              {summary[key] ?? 0}
            </p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Status */}
        <div className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-zinc-900">Tasks by Status</h2>

          <p className="mt-1 text-sm text-zinc-500">
            Current task distribution.
          </p>

          <div className="mt-6 h-72">
            {statusData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-zinc-400">
                No task data available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={100}
                    paddingAngle={2}
                  >
                    {statusData.map((entry) => (
                      <Cell
                        key={entry.status}
                        fill={
                          STATUS_CHART_COLORS[entry.rawStatus] ?? "#64748b"
                        }
                      />
                    ))}
                  </Pie>

                  <Tooltip
                    contentStyle={{
                      borderRadius: "8px",
                      border: "1px solid #e4e4e7",
                      fontSize: "12px",
                    }}
                  />

                  <Legend iconType="circle" iconSize={8} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Trend */}
        <div className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-zinc-900">Completion Trend</h2>

          <p className="mt-1 text-sm text-zinc-500">
            Tasks completed over the last eight weeks.
          </p>

          <div className="mt-6 h-72">
            {trendData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-zinc-400">
                No completion data available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <CartesianGrid
                    stroke="#e4e4e7"
                    strokeDasharray="3 3"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="week"
                    tick={{ fontSize: 12, fill: "#71717a" }}
                    axisLine={{ stroke: "#e4e4e7" }}
                    tickLine={false}
                  />

                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: "#71717a" }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip
                    contentStyle={{
                      borderRadius: "8px",
                      border: "1px solid #e4e4e7",
                      fontSize: "12px",
                    }}
                  />

                  <Line
                    type="monotone"
                    dataKey="completed"
                    name="Completed Tasks"
                    stroke="#2563eb"
                    strokeWidth={2}
                    dot={{ r: 3.5, fill: "#2563eb", strokeWidth: 0 }}
                    activeDot={{ r: 5, fill: "#1d4ed8" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Assignees */}
      <div className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-zinc-900">Tasks by Assignee</h2>

        <p className="mt-1 text-sm text-zinc-500">
          Distribution of assigned tasks.
        </p>

        <div className="mt-5 overflow-x-auto">
          {assigneeData.length === 0 ? (
            <p className="py-8 text-center text-sm text-zinc-400">
              No assignment data available.
            </p>
          ) : (
            <table className="w-full min-w-[400px] text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 text-xs font-medium uppercase tracking-wider text-zinc-500">
                  <th className="px-3 py-3">Member</th>

                  <th className="px-3 py-3">Workload</th>

                  <th className="px-3 py-3 text-right">Tasks</th>
                </tr>
              </thead>

              <tbody>
                {assigneeData.map((member) => {
                  const widthPercent =
                    member.count > 0
                      ? Math.max(8, Math.round((member.count / maxAssigneeCount) * 100))
                      : 0;

                  return (
                    <tr
                      key={member.name}
                      className="border-b border-zinc-100 last:border-none hover:bg-zinc-50/70"
                    >
                      <td className="px-3 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-zinc-200 bg-zinc-100 text-xs font-semibold text-zinc-700">
                            {member.name.charAt(0).toUpperCase()}
                          </span>
                          <span className="font-medium text-zinc-900">
                            {member.name}
                          </span>
                        </div>
                      </td>

                      <td className="w-48 px-3 py-3.5">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                          {widthPercent > 0 && (
                            <div
                              className="h-full rounded-full bg-blue-600"
                              style={{ width: `${widthPercent}%` }}
                            />
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-3.5 text-right font-semibold tabular-nums text-zinc-900">
                        {member.count}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
