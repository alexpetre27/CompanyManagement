import Link from "next/link";
import { Users, Globe, Github } from "lucide-react";
import { ProjectCardProps } from "@/types/project";
import { StatusBadge } from "@/components/projects/StatusBadge";

/** A project in the grid view. The whole card is one link to the project's page. */
export function ProjectCard({ project }: ProjectCardProps) {
  const members = project.teamCount || 0;
  const stack = project.techStack ?? [];

  return (
    <Link
      href={`/projects/${project.id}`}
      className="group flex h-full flex-col rounded-panel border border-line bg-white p-5 elevate transition-[translate,box-shadow,border-color] duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:elevate-lift"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <StatusBadge status={project.status} />
        {project.version && (
          <span className="truncate text-xs font-medium tabular-nums text-slate-500">{project.version}</span>
        )}
      </div>

      <h3 className="type-wide mb-1.5 text-base font-bold leading-snug text-ink group-hover:text-indigo-700">
        {project.name}
      </h3>
      <p className="mb-4 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-500">
        {project.description || "No description provided."}
      </p>

      {stack.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-1.5">
          {stack.slice(0, 3).map((tech) => (
            <span key={tech} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
              {tech}
            </span>
          ))}
          {stack.length > 3 && <span className="px-1 py-0.5 text-xs text-slate-500">+{stack.length - 3} more</span>}
        </div>
      )}

      <div className="mt-auto flex items-center justify-between border-t border-line pt-4 text-slate-500">
        <span className="flex items-center gap-1.5 text-xs font-medium">
          <Users size={14} aria-hidden="true" />
          {members === 1 ? "1 member" : `${members} members`}
        </span>
        <span className="flex items-center gap-2.5 text-xs">
          {project.port != null && <span className="tabular-nums">Port {project.port}</span>}
          {project.repoUrl && (
            <>
              <Github size={14} aria-hidden="true" />
              <span className="sr-only">Has a repository</span>
            </>
          )}
          {project.liveUrl && (
            <>
              <Globe size={14} aria-hidden="true" />
              <span className="sr-only">Has a live URL</span>
            </>
          )}
        </span>
      </div>
    </Link>
  );
}
