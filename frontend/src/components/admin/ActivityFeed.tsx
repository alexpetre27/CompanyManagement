import { Activity, AlertTriangle, History, UserPlus } from "lucide-react";
import type { Log } from "@/types/dashboard";
import { cn } from "@/lib/utils";

const KIND = {
  SUCCESS: { icon: Activity, dot: "bg-emerald-400/15 text-emerald-300" },
  ERROR: { icon: AlertTriangle, dot: "bg-rose-400/20 text-rose-300" },
  INFO: { icon: UserPlus, dot: "bg-paper/10 text-paper/80" },
} as const;

/**
 * What happened recently, newest first: this page load's health check, then account sign-ups
 * (the backend records no other events yet). A timeline on the night surface.
 */
export function ActivityFeed({ logs }: { logs: Log[] }) {
  return (
    <section aria-labelledby="activity-heading" className="overflow-hidden rounded-panel bg-night text-paper">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-paper/10 px-5 py-4">
        <h2 id="activity-heading" className="type-wide flex items-center gap-2 text-[0.9375rem] font-bold">
          <History size={16} aria-hidden="true" className="text-paper/60" />
          Activity
        </h2>
        <p className="text-xs text-paper/60">Health checks and sign-ups</p>
      </div>

      <ol className="max-h-96 overflow-y-auto px-5 py-4">
        {logs.map((log, i) => {
          const kind = KIND[log.type as keyof typeof KIND] ?? KIND.INFO;
          const Icon = kind.icon;
          return (
            <li key={`${log.time}-${log.type}-${log.msg}`} className="relative flex gap-3.5 pb-4 last:pb-0">
              {/* The line joining this entry to the next one. */}
              {i < logs.length - 1 && (
                <span aria-hidden="true" className="absolute top-8 bottom-0 left-3.5 w-px bg-paper/10" />
              )}
              <span
                aria-hidden="true"
                className={cn("relative flex size-7 shrink-0 items-center justify-center rounded-full", kind.dot)}
              >
                <Icon size={14} />
              </span>
              <div className="min-w-0 flex-1 pt-0.5">
                <p className="text-sm text-paper/90">{log.msg}</p>
                <p className="text-xs tabular-nums text-paper/55">{log.time}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
