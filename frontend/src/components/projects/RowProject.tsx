import Link from "next/link";
import { Users } from "lucide-react";
import type { DashboardProject } from "@/types/dashboard";
import { StatusDot } from "@/components/projects/StatusBadge";

export function ProjectRow({ id, name, version, updatedAt, status, teamCount }: DashboardProject) {
  const members = Math.max(0, Number(teamCount) || 0);

  return (
    <Link
      href={`/projects/${id}`}
      className="group flex items-center justify-between gap-4 rounded-xl px-3 py-3 transition-colors hover:bg-slate-50"
    >
      <div className="flex min-w-0 items-center gap-3">
        <StatusDot status={status} />
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold leading-tight text-ink group-hover:text-indigo-700">
            {name} <span className="ml-1 text-xs font-medium tabular-nums text-slate-500">{version}</span>
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            {/* The API sends "never updated" when there is no timestamp. */}
            {updatedAt?.startsWith("never") ? "Never updated" : `Updated ${updatedAt}`}
          </p>
        </div>
      </div>
      <span className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-slate-500">
        <Users size={14} aria-hidden="true" />
        {members === 0 ? "No members" : members === 1 ? "1 member" : `${members} members`}
      </span>
    </Link>
  );
}
