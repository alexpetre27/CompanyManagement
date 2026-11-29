import { cn } from "@/lib/utils";

/** Title row of a panel (a Card): a slightly widened heading, an optional icon, and one action on the right. */
export function PanelHeader({
  title,
  id,
  icon,
  action,
  as: Heading = "h2",
  className,
}: {
  title: React.ReactNode;
  id?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  as?: "h2" | "h3";
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-3 px-5 pt-5 pb-3", className)}>
      <Heading id={id} className="type-wide flex items-center gap-2 text-[0.9375rem] font-bold text-ink">
        {icon && (
          <span aria-hidden="true" className="text-indigo-600">
            {icon}
          </span>
        )}
        {title}
      </Heading>
      {action}
    </div>
  );
}

/** A quiet text link for a panel header ("All projects", "Manage team"). */
export const panelLinkClass =
  "rounded-md px-2 py-1 -mr-2 text-sm font-semibold text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700 transition-colors";
