import { cn } from "@/lib/utils";
import { CountUp } from "@/components/CountUp";

/**
 * Counts a stat value up when it is a plain count (12) or a percentage ("40%");
 * anything else ("Online", "10:27") is shown as it is.
 */
export function countUpValue(value: React.ReactNode): React.ReactNode {
  if (typeof value === "number" && Number.isFinite(value)) return <CountUp value={value} />;
  if (typeof value === "string") {
    const match = /^(\d+)(%?)$/.exec(value.trim());
    if (match) return <CountUp value={Number(match[1])} suffix={match[2]} />;
  }
  return value;
}

export type StatAccent = "indigo" | "violet" | "emerald" | "amber" | "slate";

export interface StatItem {
  label: string;
  value: React.ReactNode;
  /** Optional second line under the number, e.g. "of 4 total". */
  hint?: React.ReactNode;
  icon?: React.ReactNode;
  /** Colour of the icon tile: each figure keeps one identity colour wherever it appears. */
  accent?: StatAccent;
  /** Colours the number, e.g. a status that is down. */
  tone?: "default" | "good" | "bad";
}

const TONE: Record<NonNullable<StatItem["tone"]>, string> = {
  default: "text-ink",
  good: "text-emerald-700",
  bad: "text-rose-600",
};

// Explicit dark variants: the -600 shades stay solid fills elsewhere (checkboxes, buttons),
// so they are not remapped globally.
const ACCENT: Record<StatAccent, string> = {
  indigo: "bg-indigo-50 text-indigo-600 dark:text-indigo-300",
  violet: "bg-violet-50 text-violet-600 dark:text-violet-300",
  emerald: "bg-emerald-50 text-emerald-600 dark:text-emerald-300",
  amber: "bg-amber-50 text-amber-600 dark:text-amber-300",
  slate: "bg-slate-100 text-slate-500",
};

/**
 * Key numbers as one band split by hairlines, instead of a row of separate cards.
 * Two columns on small screens, four from lg up.
 */
export function StatBand({ items, className }: { items: StatItem[]; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-2 lg:grid-cols-4 rounded-panel border border-line bg-white elevate", className)}>
      {items.map((item, i) => (
        <div
          key={item.label}
          className={cn(
            "flex min-w-0 flex-col gap-3 px-5 py-5 border-line",
            i % 2 === 1 && "border-l",
            i > 0 && "lg:border-l",
            i >= 2 && "border-t lg:border-t-0",
          )}
        >
          <dt className="flex min-w-0 items-center gap-2.5 text-sm font-medium text-slate-500">
            {item.icon && (
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-lg [&_svg]:size-4",
                  ACCENT[item.accent ?? "slate"],
                )}
              >
                {item.icon}
              </span>
            )}
            <span className="truncate">{item.label}</span>
          </dt>
          <dd className={cn("type-display text-[1.75rem] leading-none tabular-nums truncate", TONE[item.tone ?? "default"])}>
            {countUpValue(item.value)}
          </dd>
          {item.hint && <dd className="-mt-1 text-xs text-slate-500">{item.hint}</dd>}
        </div>
      ))}
    </dl>
  );
}
