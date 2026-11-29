import { cn } from "@/lib/utils";

const STATUS: Record<string, { label: string; pill: string; dot: string }> = {
  ACTIVE: { label: "Active", pill: "bg-indigo-50 text-indigo-700", dot: "bg-indigo-500" },
  ON_HOLD: { label: "On hold", pill: "bg-amber-50 text-amber-800", dot: "bg-amber-500" },
  COMPLETED: { label: "Completed", pill: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" },
};

function lookup(status: string | null | undefined) {
  const key = (status || "").toUpperCase();
  return (
    STATUS[key] ?? {
      label: key ? key.charAt(0) + key.slice(1).toLowerCase().replace(/_/g, " ") : "Unknown",
      pill: "bg-slate-100 text-slate-600",
      dot: "bg-slate-400",
    }
  );
}

/** A project's status as a small pill with a coloured dot, in sentence case ("On hold"). */
export function StatusBadge({ status, className }: { status: string | null | undefined; className?: string }) {
  const s = lookup(status);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        s.pill,
        className,
      )}
    >
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", s.dot)} />
      {s.label}
    </span>
  );
}

/** Just the dot, for dense rows; the label is read out to screen readers. */
export function StatusDot({ status }: { status: string | null | undefined }) {
  const s = lookup(status);
  return (
    <span className={cn("inline-block size-2 shrink-0 rounded-full", s.dot)}>
      <span className="sr-only">{s.label}</span>
    </span>
  );
}
