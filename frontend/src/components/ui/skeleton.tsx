import { cn } from "@/lib/utils";

/** A placeholder shape with a soft shimmer. Purely visual: the loading region around it is announced. */
export function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="skeleton" aria-hidden="true" className={cn("skeleton rounded-md", className)} {...props} />;
}

/** The same placeholder as an inline element, for a spot inside a line of text (a <p>, a heading). */
export function InlineSkeleton({ className }: { className?: string }) {
  return (
    <span
      data-slot="skeleton"
      aria-hidden="true"
      className={cn("skeleton inline-block h-[0.85em] w-24 max-w-full rounded-md align-middle", className)}
    />
  );
}
