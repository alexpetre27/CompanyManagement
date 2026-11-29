import Link from "next/link";
import { FolderPlus, UserPlus } from "lucide-react";
import { countUpValue } from "@/components/projects/StatTitle";

/** One figure in the overview's admin strip; cells are separated by hairlines rather than boxed. */
export function AdminQuickStat({
  label,
  value,
  sub,
  alert = false,
}: {
  label: string;
  value: React.ReactNode;
  sub: React.ReactNode;
  alert?: boolean;
}) {
  return (
    <div className="border-paper/10 pr-4 even:border-l even:pl-5 md:border-l md:px-5 md:first:border-l-0 md:first:pl-0">
      <dt className="text-sm font-medium text-paper/65">{label}</dt>
      <dd className={`type-display mt-1.5 text-2xl leading-none tabular-nums ${alert ? "text-rose-300" : ""}`}>
        {countUpValue(value)}
      </dd>
      <dd className="mt-1.5 text-xs text-paper/60">{sub}</dd>
    </div>
  );
}

/** A shortcut tile. Clickable tiles are the only things that lift on hover. */
export function QuickActionLink({
  href,
  icon,
  label,
  tile,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  /** Colours of the icon tile. */
  tile: string;
}) {
  return (
    <Link
      href={href}
      className="flex flex-col items-center justify-center gap-2 rounded-xl border border-line bg-white p-3.5 text-slate-600 transition-[translate,box-shadow,border-color,color] duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:text-ink hover:elevate-lift"
    >
      <span aria-hidden="true" className={`flex size-9 items-center justify-center rounded-lg ${tile}`}>
        {icon}
      </span>
      <span className="text-xs font-semibold">{label}</span>
    </Link>
  );
}

/** The admin shortcuts, shared by the overview and its loading skeleton (they are plain links). */
export function AdminQuickActions() {
  return (
    <div className="grid grid-cols-2 gap-2">
      <QuickActionLink
        href="/projects"
        icon={<FolderPlus size={18} />}
        label="New Project"
        tile="bg-indigo-50 text-indigo-600 dark:text-indigo-300"
      />
      <QuickActionLink
        href="/users?add=1"
        icon={<UserPlus size={18} />}
        label="Add person"
        tile="bg-emerald-50 text-emerald-600 dark:text-emerald-300"
      />
    </div>
  );
}
