"use client";

import Link from "next/link";
import { Layers, Users } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { panelLinkClass } from "@/components/Panel";
import { BackToProjects } from "@/components/projects/BackToProjects";
import { useViewer } from "@/components/ViewerContext";
import { LoadingPage, PageHeaderSkeleton, PanelSkeleton, SkeletonLine, range } from "@/components/skeletons";

export default function Loading() {
  const { isAdmin } = useViewer();

  return (
    <LoadingPage label="Loading project">
      <PageHeaderSkeleton
        above={<BackToProjects />}
        meta
        titleWidth="w-64"
        action={
          isAdmin && (
            <div className="flex shrink-0 gap-3">
              <Skeleton className="h-9 w-20 rounded-lg" />
              <Skeleton className="h-9 w-24 rounded-lg" />
            </div>
          )
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <PanelSkeleton title="About" icon={<Layers size={16} />} className="pb-6">
            <div className="px-5">
              {/* 15px text at leading-relaxed. */}
              <SkeletonLine line="h-[1.5234rem]" className="w-full" />
              <SkeletonLine line="h-[1.5234rem]" className="w-11/12" />
              <SkeletonLine line="h-[1.5234rem]" className="w-2/3" />
              <div className="mt-5 flex flex-wrap gap-2">
                {["w-16", "w-20", "w-14", "w-24"].map((w) => (
                  <Skeleton key={w} className={`h-7 rounded-lg ${w}`} />
                ))}
              </div>
            </div>
          </PanelSkeleton>

          <PanelSkeleton
            title="Team members"
            icon={<Users size={16} />}
            className="pb-5"
            action={
              isAdmin && (
                <Link href="/users" className={panelLinkClass}>
                  Manage team
                </Link>
              )
            }
          >
            <div className="grid grid-cols-1 gap-2 px-5 sm:grid-cols-2">
              {range(2).map((i) => (
                <div key={i} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2.5">
                  <Skeleton className="size-8 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <SkeletonLine line="h-5" className="w-28" />
                    <SkeletonLine line="h-4" className="w-16" />
                  </div>
                </div>
              ))}
            </div>
          </PanelSkeleton>
        </div>

        <div className="space-y-6">
          <PanelSkeleton title="Details" className="pb-5">
            <div className="px-5">
              {range(2).map((i) => (
                <div key={i} className="flex items-center justify-between border-t border-line py-2.5 first:border-t-0">
                  <SkeletonLine className="w-16" />
                  <SkeletonLine className="w-20" />
                </div>
              ))}
            </div>
            <div className="mt-2 space-y-2 border-t border-line px-5 pt-4">
              <Skeleton className="h-10 w-full rounded-lg" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
          </PanelSkeleton>
        </div>
      </div>
    </LoadingPage>
  );
}
