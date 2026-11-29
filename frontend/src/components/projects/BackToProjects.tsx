import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/** The back link over a project's title (also shown by the page's loading skeleton). */
export function BackToProjects() {
  return (
    <Link
      href="/projects"
      aria-label="Back to projects"
      className="-ml-1 inline-flex items-center gap-1.5 rounded-md px-1 py-0.5 text-sm font-semibold text-slate-500 transition-colors hover:text-indigo-700"
    >
      <ArrowLeft size={16} aria-hidden="true" />
      Projects
    </Link>
  );
}
