import { cn } from "@/lib/utils";

/**
 * A status dot. Only an alert pulses: steady states stay still, so the eye goes to problems.
 * Decorative; the status is always written next to it.
 */
export function PulseDot({ tone, className }: { tone: "good" | "bad"; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("relative inline-flex size-2 shrink-0", className)}>
      {tone === "bad" && <span className="absolute inset-0 animate-ping rounded-full bg-rose-400 opacity-75" />}
      <span className={cn("relative inline-flex size-full rounded-full", tone === "good" ? "bg-emerald-500" : "bg-rose-500")} />
    </span>
  );
}
