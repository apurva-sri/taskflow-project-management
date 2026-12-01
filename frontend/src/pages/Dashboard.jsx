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

const COLORS = [
  "#737373",
  "#404040",
  "#a3a3a3",
  "#171717",
  "#d4d4d4",
  "#525252",
];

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
  },
  {
    key: "overdueTasks",
    label: "Overdue",
    icon: AlertCircle,
  },
  {
    key: "dueThisWeek",
    label: "Due This Week",
    icon: CalendarDays,
  },
  {
    key: "completedThisWeek",
    label: "Completed This Week",
    icon: CheckCircle2,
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

  // Transform backend completion trend into chart-friendly data.
  const trendData = (dashboard.completionTrend ?? []).map((week) => ({
    week: formatWeek(week.weekStart),
    completed: week.completed,
  }));

  return (
    <div className="space-y-8">
      {/* Heading */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>

        <p className="mt-2 text-sm text-neutral-500">
          Overview of your workspace and task progress.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statConfig.map(({ key, label, icon: Icon }) => (
          <div key={key} className="border border-neutral-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-neutral-500">{label}</p>

              <Icon size={19} className="text-neutral-500" />
            </div>

            <p className="mt-4 text-3xl font-semibold tracking-tight">
              {summary[key] ?? 0}
            </p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Status */}
        <div className="border border-neutral-200 bg-white p-5">
          <h2 className="font-semibold">Tasks by Status</h2>

          <p className="mt-1 text-sm text-neutral-500">
            Current task distribution.
          </p>

          <div className="mt-6 h-72">
            {statusData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-neutral-400">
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
                    paddingAngle={3}
                  >
                    {statusData.map((entry, index) => (
                      <Cell
                        key={entry.status}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>

                  <Tooltip />

                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Trend */}
        <div className="border border-neutral-200 bg-white p-5">
          <h2 className="font-semibold">Completion Trend</h2>

          <p className="mt-1 text-sm text-neutral-500">
            Tasks completed over the last eight weeks.
          </p>

          <div className="mt-6 h-72">
            {trendData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-neutral-400">
                No completion data available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />

                  <XAxis dataKey="week" tick={{ fontSize: 12 }} />

                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />

                  <Tooltip />

                  <Line
                    type="monotone"
                    dataKey="completed"
                    name="Completed Tasks"
                    stroke="#171717"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Assignees */}
      <div className="border border-neutral-200 bg-white p-5">
        <h2 className="font-semibold">Tasks by Assignee</h2>

        <p className="mt-1 text-sm text-neutral-500">
          Distribution of assigned tasks.
        </p>

        <div className="mt-5 overflow-x-auto">
          {assigneeData.length === 0 ? (
            <p className="py-8 text-center text-sm text-neutral-400">
              No assignment data available.
            </p>
          ) : (
            <table className="w-full min-w-[400px] text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-neutral-500">
                  <th className="px-3 py-3 font-medium">Member</th>

                  <th className="px-3 py-3 font-medium">Tasks</th>
                </tr>
              </thead>

              <tbody>
                {assigneeData.map((member) => (
                  <tr key={member.name} className="border-b border-neutral-100">
                    <td className="px-3 py-4">{member.name}</td>

                    <td className="px-3 py-4 font-medium">{member.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
