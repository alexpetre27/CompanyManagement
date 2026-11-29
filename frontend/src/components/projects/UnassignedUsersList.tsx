"use client";

import { useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { assignUserAction } from "@/lib/actions/user";
import type { ProjectRole, User } from "@/types/user";
import type { Project } from "@/types/project";

interface SelectionData {
  projectId: string;
  projectRole: ProjectRole;
}

type SelectionState = Record<number, SelectionData>;

interface UnassignedUsersListProps {
  users: User[];
  projects: Project[];
}

interface UserRowProps {
  user: User;
  projects: Project[];
  loading: boolean;
  selection?: SelectionData;
  onSelect: (userId: number, data: Partial<SelectionData>) => void;
  onAssign: (userId: number) => void;
}

const PROJECT_ROLES: { value: ProjectRole; label: string }[] = [
  { value: "DEVELOPER", label: "Developer" },
  { value: "MANAGER", label: "Manager" },
  { value: "DESIGNER", label: "Designer" },
];

const SELECT_CLASS =
  "w-full h-10 rounded-lg border border-input px-3 text-sm font-medium text-slate-700 bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100";

export function UnassignedUsersList({ users, projects }: UnassignedUsersListProps) {
  const router = useRouter();
  const [loadingIds, setLoadingIds] = useState<Set<number>>(new Set());
  const [selections, setSelections] = useState<SelectionState>({});

  const unassignedUsers = useMemo(
    () => users.filter((u) => u.role !== "ADMIN" && u.projectId == null),
    [users],
  );
  const readyCount = unassignedUsers.filter((u) => selections[u.id]?.projectId).length;

  const updateSelection = useCallback((userId: number, data: Partial<SelectionData>) => {
    setSelections((prev) => ({
      ...prev,
      [userId]: {
        projectId: prev[userId]?.projectId || "",
        projectRole: prev[userId]?.projectRole || "DEVELOPER",
        ...data,
      },
    }));
  }, []);

  const assignOne = useCallback(
    async (userId: number): Promise<boolean> => {
      const selection = selections[userId];
      if (!selection?.projectId) {
        toast.error("Choose a project first.");
        return false;
      }

      setLoadingIds((prev) => new Set(prev).add(userId));
      const result = await assignUserAction(userId, Number(selection.projectId), selection.projectRole);
      setLoadingIds((prev) => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });

      if (!result.success) {
        toast.error(result.message);
        return false;
      }
      return true;
    },
    [selections],
  );

  const handleAssign = useCallback(
    async (userId: number) => {
      if (await assignOne(userId)) {
        toast.success("User assigned");
        router.refresh();
      }
    },
    [assignOne, router],
  );

  const assignAll = useCallback(async () => {
    const ready = unassignedUsers.filter((u) => selections[u.id]?.projectId);
    if (!ready.length) {
      toast.error("Choose a project for at least one person first.");
      return;
    }
    const results = await Promise.all(ready.map((u) => assignOne(u.id)));
    const successCount = results.filter(Boolean).length;
    if (successCount > 0) {
      toast.success(successCount === 1 ? "1 person assigned" : `${successCount} people assigned`);
      router.refresh();
    }
  }, [unassignedUsers, selections, assignOne, router]);

  return (
    <Card className="overflow-hidden border-indigo-200">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-indigo-100 bg-indigo-50/70 px-6 py-5">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-9 items-center justify-center rounded-lg bg-indigo-600 text-paper"
          >
            <UserPlus size={18} />
          </span>
          <div>
            <h2 className="type-wide text-base font-bold text-ink">
              Not on a project yet ({unassignedUsers.length})
            </h2>
            <p className="text-sm text-slate-500">Pick a project and a role for each person, then assign them.</p>
          </div>
        </div>

        {unassignedUsers.length > 1 && (
          <Button
            onClick={assignAll}
            disabled={loadingIds.size > 0 || readyCount === 0}
            className="h-10 rounded-lg px-5"
          >
            {loadingIds.size > 0 && <Loader2 className="animate-spin" aria-hidden="true" />}
            {readyCount > 0 ? `Assign ${readyCount} selected` : "Assign selected"}
          </Button>
        )}
      </div>

      <div className="divide-y divide-line">
        {unassignedUsers.length === 0 ? (
          <p className="p-10 text-center text-sm font-semibold text-slate-500">Everyone is on a project.</p>
        ) : (
          unassignedUsers.map((user) => (
            <UserRow
              key={user.id}
              user={user}
              projects={projects}
              loading={loadingIds.has(user.id)}
              selection={selections[user.id]}
              onSelect={updateSelection}
              onAssign={handleAssign}
            />
          ))
        )}
      </div>
    </Card>
  );
}

function UserRow({ user, projects, loading, selection, onSelect, onAssign }: UserRowProps) {
  const displayName = user.name || "Unknown user";
  return (
    // The p-6 class is also what the e2e suite uses to find a row.
    <div className="p-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-6">
      <div className="flex min-w-60 items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-sm font-bold text-indigo-700"
        >
          {(user.name || "U").slice(0, 2).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink">{displayName}</p>
          <p className="truncate text-xs text-slate-500">{user.email}</p>
        </div>
      </div>

      <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
        <select
          value={selection?.projectId || ""}
          onChange={(e) => onSelect(user.id, { projectId: e.target.value })}
          aria-label={`Project for ${displayName}`}
          className={SELECT_CLASS}
        >
          <option value="" disabled>
            Choose a project
          </option>
          {projects.map((project) => (
            <option key={project.id} value={String(project.id)}>
              {project.name}
            </option>
          ))}
        </select>
        <select
          value={selection?.projectRole || "DEVELOPER"}
          onChange={(e) => onSelect(user.id, { projectRole: e.target.value as ProjectRole })}
          aria-label={`Project role for ${displayName}`}
          className={SELECT_CLASS}
        >
          {PROJECT_ROLES.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </div>

      <Button
        onClick={() => onAssign(user.id)}
        disabled={loading || !selection?.projectId}
        className="h-10 rounded-lg lg:w-28"
      >
        {loading && <Loader2 className="animate-spin" aria-hidden="true" />}
        Assign
      </Button>
    </div>
  );
}
