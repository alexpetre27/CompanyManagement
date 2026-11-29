import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

/*
 * Building blocks for the routes' loading.tsx files.
 *
 * A skeleton is the page with its data missing, not a grey sketch of it: fixed text (page titles,
 * descriptions, panel titles) is shown for real, and only what comes from the server is a
 * placeholder. Each shape copies the size and position of what replaces it, so the swap to the
 * loaded page happens in place, with nothing moving or popping in.
 */

/** Natural-looking line lengths, cycled through by index. */
const LINE_WIDTHS = ["w-40", "w-32", "w-48", "w-36", "w-28", "w-44"];
const line = (i: number) => LINE_WIDTHS[i % LINE_WIDTHS.length];
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** The greeting's name exactly as the API builds it: the first word, first letter upper-cased. */
export function greetingName(name: string): string {
  const first = name.trim().split(/\s+/)[0] ?? "";
  return first ? first.charAt(0).toUpperCase() + first.slice(1) : "User";
}

/**
 * The frame of a loading page. Shown at once, with no fade: Next.js removes the previous page as
 * soon as this mounts, so any delay would only show an empty area. Only the short label is
 * announced (the frame also holds real text, which should not be read out as a status update).
 */
export function LoadingPage({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div aria-busy="true" className={cn("flex w-full flex-col gap-6", className)}>
      <span role="status" className="sr-only">
        {label}
      </span>
      {children}
    </div>
  );
}

/** A placeholder that takes exactly one line of text: `line` is the line's height (h-5 for text-sm). */
export function SkeletonLine({ line = "h-5", className }: { line?: string; className?: string }) {
  return (
    <div aria-hidden="true" className={cn("flex items-center", line)}>
      <Skeleton className={cn("h-[62%] w-32 max-w-full", className)} />
    </div>
  );
}

/** Stands in for PageHeader when the title itself is data (e.g. a project's name). */
export function PageHeaderSkeleton({
  titleWidth = "w-56",
  above,
  meta = false,
  action,
}: {
  titleWidth?: string;
  /** Real content over the title, e.g. the back link. */
  above?: React.ReactNode;
  /** A status pill next to the title. */
  meta?: boolean;
  action?: React.ReactNode;
}) {
  // Line boxes match PageHeader exactly: the title is 1.75rem / 2rem at leading 1.1,
  // the description one 15px line at the body's 1.5 leading.
  return (
    <div className="flex flex-col gap-4 pt-2 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0 flex-1">
        {above && <div className="mb-3">{above}</div>}
        <div className="flex h-[1.925rem] items-center gap-3 md:h-[2.2rem]">
          <Skeleton className={cn("h-[80%] max-w-full", titleWidth)} />
          {meta && <Skeleton className="h-6 w-24 rounded-full" />}
        </div>
        <SkeletonLine line="mt-2 h-[1.40625rem]" className="w-40" />
      </div>
      {action}
    </div>
  );
}

/** Placeholder for a page's main button (New Project, Add person, ...). */
export const ButtonSkeleton = ({ className }: { className?: string }) => (
  <Skeleton className={cn("h-10 w-32 shrink-0 rounded-lg", className)} />
);

/**
 * The number placeholder for StatBand: skeletons render the real StatBand (labels, icons and
 * colours are fixed) with this in place of each value.
 */
export const statValue = <Skeleton className="h-7 w-14" />;

/** A Card with its real PanelHeader title; the body is up to the caller. */
export function PanelSkeleton({
  title,
  icon,
  action,
  children,
  className,
}: {
  title: React.ReactNode;
  icon?: React.ReactNode;
  /** Real content (a link) or a placeholder for the header's action. */
  action?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-panel border border-line bg-white elevate", className)}>
      <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3">
        <p className="type-wide flex items-center gap-2 text-[0.9375rem] font-bold text-ink">
          {icon && (
            <span aria-hidden="true" className="text-indigo-600">
              {icon}
            </span>
          )}
          {title}
        </p>
        {action}
      </div>
      {children}
    </div>
  );
}

/**
 * Rows of a panel list. Without `avatar` they match ProjectRow (status dot, name, "Updated ...");
 * with it, a person row (avatar, name, email). Heights match the real rows line for line.
 */
export function RowsSkeleton({ rows = 4, avatar = false }: { rows?: number; avatar?: boolean }) {
  return (
    <div className="px-5 pb-2">
      {range(rows).map((i) => (
        <div key={i} className={cn("flex items-center justify-between gap-4", avatar ? "py-2.5" : "py-3")}>
          <div className="flex min-w-0 flex-1 items-center gap-3">
            {avatar ? (
              <Skeleton className="size-9 shrink-0 rounded-lg" />
            ) : (
              <Skeleton className="size-2 shrink-0 rounded-full" />
            )}
            <div className="min-w-0 flex-1">
              <SkeletonLine line={avatar ? "h-5" : "h-[1.09375rem]"} className={line(i)} />
              <SkeletonLine line={avatar ? "h-4" : "mt-0.5 h-4"} className="w-24" />
            </div>
          </div>
          <Skeleton className="h-3 w-20 shrink-0" />
        </div>
      ))}
    </div>
  );
}

/** A task tile of the My tasks list: check circle, title, project. */
export function TaskTileSkeleton() {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line px-2.5 py-2.5">
      <Skeleton className="size-5 shrink-0 rounded-full" />
      <div className="min-w-0 flex-1">
        <SkeletonLine line="h-5" className="w-3/4" />
        <SkeletonLine line="mt-0.5 h-4" className="w-1/3" />
      </div>
    </div>
  );
}

/** Stands in for the projects grid (ProjectCard). */
export function ProjectCardsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {range(count).map((i) => (
        <div key={i} className="flex flex-col rounded-panel border border-line bg-white p-5 elevate">
          <div className="mb-4 flex items-center justify-between">
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-3 w-10" />
          </div>
          <Skeleton className={cn("mb-3 h-4.5", line(i))} />
          <Skeleton className="mb-2 h-3.5 w-full" />
          <Skeleton className="mb-4 h-3.5 w-4/5" />
          <div className="mb-4 flex gap-1.5">
            <Skeleton className="h-5 w-12 rounded-md" />
            <Skeleton className="h-5 w-14 rounded-md" />
            <Skeleton className="h-5 w-10 rounded-md" />
          </div>
          <div className="flex items-center justify-between border-t border-line pt-4">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-16" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** A data table with its real column headings; the first column has an avatar. */
export function TableSkeleton({ columns, rows = 6 }: { columns: string[]; rows?: number }) {
  return (
    <div className="overflow-hidden rounded-panel border border-line bg-white elevate">
      <div className="grid h-11 grid-cols-[1fr_1.2fr_0.9fr_1.2fr_1.5rem] items-center gap-6 border-b border-line bg-slate-50/70 px-6 text-xs font-semibold text-slate-500">
        {columns.map((c) => (
          <span key={c} className="truncate">
            {c}
          </span>
        ))}
      </div>
      {range(rows).map((r) => (
        <div
          key={r}
          className="grid grid-cols-[1fr_1.2fr_0.9fr_1.2fr_1.5rem] items-center gap-6 border-b border-line px-6 py-4 last:border-b-0"
        >
          <div className="flex items-center gap-3">
            <Skeleton className="size-8 shrink-0 rounded-lg" />
            <Skeleton className={cn("h-3.5 max-w-full", line(r))} />
          </div>
          <Skeleton className="h-3.5 w-44 max-w-full" />
          <Skeleton className="h-5 w-16 rounded-md" />
          <Skeleton className="h-3.5 w-28 max-w-full" />
        </div>
      ))}
    </div>
  );
}
