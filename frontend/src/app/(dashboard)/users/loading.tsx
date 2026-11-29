"use client";

import { UserPlus } from "lucide-react";
import { Card } from "@/components/ui/card";
import { InlineSkeleton, Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/PageContainer";
import { useViewer } from "@/components/ViewerContext";
import { ButtonSkeleton, LoadingPage, SkeletonLine, TableSkeleton } from "@/components/skeletons";
import { PAGE_COPY } from "@/lib/page-copy";

export default function Loading() {
  const { isAdmin } = useViewer();
  const copy = PAGE_COPY.team;

  return (
    <LoadingPage label="Loading the team" className="gap-8 pb-20">
      <PageHeader
        title={copy.title}
        description={isAdmin ? copy.adminDescription : copy.memberDescription}
        actions={isAdmin && <ButtonSkeleton className="w-31" />}
      />

      {/* Admins see the "not on a project yet" list above the table. */}
      {isAdmin && (
        <Card className="overflow-hidden border-indigo-200">
          <div className="flex items-center gap-3 border-b border-indigo-100 bg-indigo-50/70 px-6 py-5">
            <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-lg bg-indigo-600 text-paper">
              <UserPlus size={18} />
            </span>
            <div>
              <p className="type-wide text-base font-bold text-ink">
                Not on a project yet <InlineSkeleton className="w-6" />
              </p>
              <p className="text-sm text-slate-500">Pick a project and a role for each person, then assign them.</p>
            </div>
          </div>
          <div className="flex items-center gap-3 px-6 py-6">
            <Skeleton className="size-10 shrink-0 rounded-lg" />
            <div className="flex-1">
              <SkeletonLine className="w-32" />
              <SkeletonLine line="h-4" className="w-44" />
            </div>
          </div>
        </Card>
      )}

      <section className="space-y-4">
        <p className="type-wide text-[0.9375rem] font-bold text-ink">{isAdmin ? "All members" : "My colleagues"}</p>
        <div className="flex flex-wrap items-center gap-3">
          <Skeleton className="h-10 w-full rounded-lg lg:w-72" />
          <Skeleton className="h-10 w-32 rounded-lg" />
          <Skeleton className="h-10 w-36 rounded-lg" />
        </div>
        <TableSkeleton columns={["Name", "Email", "Role", "Assigned project"]} rows={3} />
      </section>
    </LoadingPage>
  );
}
