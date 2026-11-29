import Link from "next/link";
import { Users, Calendar, ChevronRight } from "lucide-react";
import { ProjectCardProps } from "@/types/project";
import { StatusDot } from "@/components/projects/StatusBadge";

/** A project in the list view. The whole row is one link to the project's page. */
export function ProjectListItem({ project }: ProjectCardProps) {
  return (
    <Link
      href={`/projects/${project.id}`}
      className="group flex items-center justify-between gap-4 rounded-xl border border-line bg-white px-4 py-3.5 transition-colors hover:border-indigo-200"
    >
      <div className="flex min-w-0 items-center gap-3.5 sm:min-w-56">
        <StatusDot status={project.status} />
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-ink group-hover:text-indigo-700">{project.name}</h3>
          <p className="text-xs font-medium tabular-nums text-slate-500">{project.version}</p>
        </div>
      </div>
      <div className="hidden min-w-0 flex-1 sm:block">
        <p className="max-w-md truncate text-xs text-slate-500">
          {project.description || "No description provided."}
        </p>
        <div className="mt-1.5 flex gap-1.5">
          {project.techStack?.slice(0, 3).map((tech) => (
            <span key={tech} className="rounded-md bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-600">
              {tech}
            </span>
          ))}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-5 text-slate-500">
        <span className="flex items-center gap-1.5">
          <Users size={14} aria-hidden="true" />
          <span className="text-xs font-semibold text-slate-600">
            {project.teamCount || 0}
            <span className="sr-only"> members</span>
          </span>
        </span>

        <span className="hidden items-center gap-1.5 md:flex">
          <Calendar size={14} aria-hidden="true" />
          <span className="text-xs font-medium">{project.updatedAt}</span>
        </span>

        <ChevronRight
          size={18}
          aria-hidden="true"
          className="text-slate-300 transition-colors group-hover:text-indigo-500"
        />
      </div>
    </Link>
  );
}
