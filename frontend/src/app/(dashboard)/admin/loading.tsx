import Link from "next/link";
import {
  AlertTriangle,
  Briefcase,
  History,
  Power,
  RefreshCw,
  Server,
  SlidersHorizontal,
  UserCheck,
  Users,
  Wrench,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/PageContainer";
import { panelLinkClass } from "@/components/Panel";
import { StatBand } from "@/components/projects/StatTitle";
import { LoadingPage, PanelSkeleton, RowsSkeleton, SkeletonLine, range, statValue } from "@/components/skeletons";
import { PAGE_COPY } from "@/lib/page-copy";

/** Admin panel: titles, labels and the fixed controls are real; figures and lists load. */
export default function Loading() {
  return (
    <LoadingPage label="Loading the admin panel" className="pb-10">
      <PageHeader
        title={PAGE_COPY.admin.title}
        description={PAGE_COPY.admin.description}
        actions={<Skeleton className="h-9 w-30 rounded-full" />}
      />

      <StatBand
        items={[
          { label: "Total users", value: statValue, icon: <Users />, accent: "violet" },
          { label: "Active projects", value: statValue, icon: <Briefcase />, accent: "indigo" },
          { label: "Signed in now", value: statValue, icon: <UserCheck />, accent: "emerald" },
          { label: "Server errors", value: statValue, icon: <AlertTriangle />, accent: "slate" },
        ]}
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <PanelSkeleton
            title="Recent users"
            icon={<Users size={16} />}
            action={
              <Link href="/users" className={panelLinkClass}>
                Manage team
              </Link>
            }
          >
            <RowsSkeleton rows={3} avatar />
          </PanelSkeleton>

          <section className="skeleton-inverse overflow-hidden rounded-panel bg-night text-paper">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-paper/10 px-5 py-4">
              <p className="type-wide flex items-center gap-2 text-[0.9375rem] font-bold">
                <History size={16} aria-hidden="true" className="text-paper/60" />
                Activity
              </p>
              <p className="text-xs text-paper/60">Health checks and sign-ups</p>
            </div>
            <div className="space-y-4 px-5 py-4">
              {range(2).map((i) => (
                <div key={i} className="flex gap-3.5">
                  <Skeleton className="size-7 shrink-0 rounded-full" />
                  <div className="flex-1 pt-0.5">
                    <SkeletonLine className="w-52" />
                    <SkeletonLine line="h-4" className="w-16" />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <PanelSkeleton title="System controls" icon={<SlidersHorizontal size={16} />}>
            <div className="space-y-4 px-5 pb-5">
              {/* Maintenance mode: on/off is data, so its state shows as a placeholder. */}
              <div className="rounded-xl border border-line bg-slate-50/60 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-slate-500"
                    >
                      <Wrench size={16} />
                    </span>
                    <div className="min-w-0">
                      <p className="type-wide text-[0.9375rem] font-bold text-ink">Maintenance mode</p>
                      <SkeletonLine className="w-44" />
                    </div>
                  </div>
                  <Skeleton className="h-5 w-10 rounded-full" />
                </div>
                <Skeleton className="mt-4 h-10 w-full rounded-lg" />
              </div>

              {/* Disruptive actions are always the same, so they are shown as they are (inert). */}
              <div inert className="overflow-hidden rounded-xl border border-rose-200">
                <p className="flex items-center gap-2 border-b border-rose-100 bg-rose-50/60 px-4 py-2.5 text-sm font-bold text-rose-700 dark:text-rose-300">
                  <AlertTriangle size={15} aria-hidden="true" />
                  Disruptive actions
                </p>
                <div className="divide-y divide-rose-100">
                  {[
                    { icon: RefreshCw, label: "Restart API", text: "Back in about 20 seconds. Requests in between fail." },
                    { icon: Power, label: "Shut down API", text: "Stays down until the container is started again." },
                  ].map(({ icon: Icon, label, text }) => (
                    <div key={label} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
                      <p className="min-w-40 flex-1 text-sm text-slate-600">{text}</p>
                      <span className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-rose-200 bg-white px-4 text-sm font-semibold text-rose-600 dark:text-rose-300">
                        <Icon size={15} aria-hidden="true" /> {label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </PanelSkeleton>

          <PanelSkeleton
            title="Server"
            icon={<Server size={16} />}
            action={
              <Link href="/status" className={panelLinkClass}>
                Full status
              </Link>
            }
          >
            <div className="px-5 pb-5 text-sm">
              {["Response time", "Database", "Server load", "Last checked"].map((label, i) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-4 border-t border-line py-2.5 first:border-t-0 last:pb-0"
                >
                  <span className="text-slate-500">{label}</span>
                  <Skeleton className={i === 1 ? "h-3.5 w-24" : "h-3.5 w-14"} />
                </div>
              ))}
            </div>
          </PanelSkeleton>
        </div>
      </div>
    </LoadingPage>
  );
}
