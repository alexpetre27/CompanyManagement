import { cn } from "@/lib/utils";

/**
 * Vertical stack for a page's sections. Pages do not animate in: each one replaces its loading
 * skeleton in place (see loading.tsx next to each page), which reads as the content filling in.
 */
export const PageContainer = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => {
  return <div className={cn("w-full flex flex-col gap-6", className)}>{children}</div>;
};

/**
 * The title block every page opens with: an expanded-width heading, one line of description,
 * and the page's main actions on the right. `meta` sits next to the title (e.g. a status pill),
 * `above` sits over it (e.g. a back link).
 */
export function PageHeader({
  title,
  description,
  actions,
  meta,
  above,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
  above?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 pt-2 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {above && <div className="mb-3">{above}</div>}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="type-display text-[1.75rem] leading-[1.1] text-ink md:text-[2rem] break-words min-w-0">
            {title}
          </h1>
          {meta}
        </div>
        {description && <p className="mt-2 max-w-[62ch] text-[0.9375rem] text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3 shrink-0">{actions}</div>}
    </header>
  );
}
