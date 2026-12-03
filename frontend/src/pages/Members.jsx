import { useEffect, useMemo, useState } from "react";
import { Search, Users } from "lucide-react";

import { getUsers } from "../api/user.api";
import { useAuth } from "../context/AuthContext";

const formatJoinedDate = (dateString) => {
  if (!dateString) return "—";

  return new Date(dateString).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const Members = () => {
  const { user } = useAuth();
  const isManager = user?.role === "MANAGER";

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [workloadFilter, setWorkloadFilter] = useState("ALL");

  useEffect(() => {
    if (!isManager) {
      setLoading(false);
      return;
    }

    const fetchMembers = async () => {
      try {
        const res = await getUsers();
        setMembers(res.users ?? []);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load members.");
      } finally {
        setLoading(false);
      }
    };

    fetchMembers();
  }, [isManager]);

  const filteredMembers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return members.filter((member) => {
      const matchesSearch =
        !query ||
        member.name.toLowerCase().includes(query) ||
        member.email.toLowerCase().includes(query);

      const matchesRole = roleFilter === "ALL" || member.role === roleFilter;

      const taskCount = member.assignedTaskCount ?? 0;
      const matchesWorkload =
        workloadFilter === "ALL" ||
        (workloadFilter === "UNASSIGNED" && taskCount === 0) ||
        (workloadFilter === "ACTIVE" && taskCount > 0);

      return matchesSearch && matchesRole && matchesWorkload;
    });
  }, [members, searchQuery, roleFilter, workloadFilter]);

  const availableCount = useMemo(
    () => members.filter((m) => (m.assignedTaskCount ?? 0) === 0).length,
    [members],
  );

  if (!isManager) {
    return (
      <div className="border border-neutral-200 bg-white p-6 text-sm text-neutral-600">
        Access to the workspace members directory is restricted to managers.
      </div>
    );
  }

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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Members</h1>
          <p className="mt-1 text-sm text-neutral-500">
            All workspace users, their roles, and current task workload.
          </p>
        </div>

        <div className="flex items-center gap-2.5 text-sm text-zinc-600">
          <span className="rounded-md border border-zinc-200 bg-white px-3 py-1.5 shadow-sm">
            Total:{" "}
            <strong className="tabular-nums text-zinc-900">
              {members.length}
            </strong>
          </span>
          <span className="rounded-md border border-zinc-200 bg-white px-3 py-1.5 shadow-sm">
            0 Tasks:{" "}
            <strong className="tabular-nums text-zinc-900">
              {availableCount}
            </strong>
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-lg border border-zinc-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name or email..."
            className="w-full rounded-md border border-zinc-300 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-blue-600"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          aria-label="Filter by role"
          className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-600"
        >
          <option value="ALL">All roles</option>
          <option value="MANAGER">Managers</option>
          <option value="MEMBER">Members</option>
        </select>

        <select
          value={workloadFilter}
          onChange={(e) => setWorkloadFilter(e.target.value)}
          aria-label="Filter by workload"
          className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-600"
        >
          <option value="ALL">All workloads</option>
          <option value="UNASSIGNED">0 assigned tasks</option>
          <option value="ACTIVE">Has assigned tasks</option>
        </select>
      </div>

      {/* Members Table */}
      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white shadow-sm">
        {filteredMembers.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-sm text-zinc-500">
            <Users size={24} className="text-zinc-400" />
            <p>No members match the current filters.</p>
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-medium uppercase tracking-wider text-zinc-500">
                <th className="px-5 py-3">Member</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Assigned Tasks</th>
                <th className="px-5 py-3">Joined</th>
              </tr>
            </thead>
            <tbody>
              {filteredMembers.map((member) => {
                const taskCount = member.assignedTaskCount ?? 0;

                return (
                  <tr
                    key={member.id}
                    className="border-b border-zinc-100 last:border-none hover:bg-zinc-50/70"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-zinc-200 bg-zinc-100 text-xs font-semibold text-zinc-700">
                          {member.name.charAt(0).toUpperCase()}
                        </span>
                        <div>
                          <p className="font-medium text-zinc-900">
                            {member.name}
                          </p>
                          <p className="text-xs text-zinc-500">
                            {member.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-block rounded-md px-2 py-0.5 text-xs font-medium ${
                          member.role === "MANAGER"
                            ? "bg-zinc-900 text-white"
                            : "border border-zinc-200 bg-zinc-100 text-zinc-700"
                        }`}
                      >
                        {member.role}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold tabular-nums text-zinc-900">
                          {taskCount}
                        </span>
                        {taskCount === 0 && (
                          <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                            Available
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 tabular-nums text-zinc-500">
                      {formatJoinedDate(member.createdAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default Members;
