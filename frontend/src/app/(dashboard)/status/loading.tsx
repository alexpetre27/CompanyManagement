import { Activity, Database, Server } from "lucide-react";
import { Card } from "@/components/ui/card";
import { InlineSkeleton, Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/PageContainer";
import { LoadingPage, PanelSkeleton, SkeletonLine, range } from "@/components/skeletons";
import { PAGE_COPY } from "@/lib/page-copy";

/** System status (admins only). The check results are data; the layout and labels are not. */
export default function Loading() {
  return (
    <LoadingPage label="Checking system status" className="pb-10">
      <PageHeader
        title={PAGE_COPY.status.title}
        meta={<Skeleton className="h-6 w-28 rounded-full" />}
        description={<InlineSkeleton className="w-96" />}
        actions={<Skeleton className="h-9 w-30 rounded-lg" />}
      />

      <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6">
        <Card className="flex-row items-center justify-between gap-4 p-5 md:p-6">
          <div className="flex min-w-0 items-center gap-4">
            <span aria-hidden="true" className="rounded-xl bg-slate-100 p-3 text-slate-400">
              <Server size={24} />
            </span>
            <div>
              <p className="text-sm font-medium text-slate-500">Core Backend</p>
              <SkeletonLine line="h-8" className="w-24" />
            </div>
          </div>
          <div className="flex flex-col items-end">
            <p className="text-xs font-medium text-slate-500">Response time</p>
            <SkeletonLine line="h-7" className="w-14" />
            <SkeletonLine line="h-4" className="w-10" />
          </div>
        </Card>

        <Card className="flex-row items-center gap-4 p-5 md:p-6">
          <span aria-hidden="true" className="rounded-xl bg-slate-100 p-3 text-slate-400">
            <Database size={24} />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-500">Database</p>
            <SkeletonLine line="h-8" className="w-32" />
            <p className="text-xs text-slate-500">As reported by the API&apos;s health check</p>
          </div>
        </Card>
      </div>

      <PanelSkeleton title="Components" icon={<Activity size={16} />} className="overflow-hidden">
        <div className="mt-1 border-t border-line">
          {range(2).map((i) => (
            <div key={i} className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 last:border-b-0">
              <div className="flex items-center gap-3.5">
                <Skeleton className="size-4.5 rounded-full" />
                <div>
                  <SkeletonLine className="w-36" />
                  <SkeletonLine line="h-4" className="w-24" />
                </div>
              </div>
              <div className="flex items-center gap-6">
                <Skeleton className="h-5 w-20 rounded-full" />
                <Skeleton className="h-3.5 w-12" />
              </div>
            </div>
          ))}
        </div>
      </PanelSkeleton>
    </LoadingPage>
  );
}
