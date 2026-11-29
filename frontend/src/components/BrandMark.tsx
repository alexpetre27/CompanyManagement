import { cn } from "@/lib/utils";

/**
 * The MicroManager mark: four service blocks on a brand-gradient tile, one of them lit.
 * Decorative; the product name always sits next to it as text.
 *
 * The gradient is a CSS background rather than an SVG <linearGradient>: the mark is rendered
 * several times per page (mobile bar, sheet, sidebar) and an SVG gradient defined inside a
 * hidden copy does not paint in the visible ones.
 */
export function BrandMark({ className, glow = true }: { className?: string; glow?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-block size-10 shrink-0 rounded-[27.5%] bg-brand",
        glow && "shadow-[0_6px_16px_-6px_rgb(79_70_229/0.6)] dark:shadow-none",
        className,
      )}
    >
      <svg viewBox="0 0 40 40" className="size-full">
        <rect x="10" y="10" width="9" height="9" rx="2.5" fill="#fff" fillOpacity="0.45" />
        <rect x="21" y="10" width="9" height="9" rx="2.5" fill="#fff" />
        <rect x="10" y="21" width="9" height="9" rx="2.5" fill="#fff" fillOpacity="0.45" />
        <rect x="21" y="21" width="9" height="9" rx="2.5" fill="#fff" fillOpacity="0.45" />
      </svg>
    </span>
  );
}

export function BrandName({ className }: { className?: string }) {
  return <span className={cn("type-wide font-extrabold tracking-tight text-ink", className)}>MicroManager</span>;
}
