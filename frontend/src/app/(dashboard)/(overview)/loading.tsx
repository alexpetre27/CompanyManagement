"use client";

import Link from "next/link";
import {
  Briefcase,
  CheckCircle2,
  FolderOpen,
  ListTodo,
  ShieldCheck,
  Target,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { panelLinkClass } from "@/components/Panel";
import { StatBand } from "@/components/projects/StatTitle";
import { AdminQuickActions, AdminQuickStat } from "@/components/dashboard/OverviewParts";
import { useViewer } from "@/components/ViewerContext";
import {
  LoadingPage,
  PanelSkeleton,
  RowsSkeleton,
  SkeletonLine,
  TaskTileSkeleton,
  greetingName,
  range,
  statValue,
} from "@/components/skeletons";

/** Overview: the greeting and every label are real; only the numbers and lists are placeholders. */
export default function Loading() {
  const { isAdmin, name } = useViewer();

  return (
    <LoadingPage label="Loading your overview" className="gap-8 pb-10">
      <header className="flex flex-col gap-3 pt-2 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="type-display text-[2.25rem] leading-[1.05] text-ink md:text-[2.75rem] break-words">
            Hello, <span className="text-brand">{greetingName(name)}</span>!
          </h1>
          <SkeletonLine line="mt-2 h-[1.40625rem]" className="w-60" />
        </div>
        <Skeleton className="h-[2.125rem] w-48 shrink-0 rounded-full" />
      </header>

      {isAdmin && (
        <section className="skeleton-inverse rounded-panel bg-night p-6 text-paper">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="type-wide flex items-center gap-2 text-[0.9375rem] font-bold text-paper">
              <ShieldCheck size={16} className="text-emerald-300" aria-hidden="true" />
              Admin overview
            </p>
            <Link
              href="/admin"
              className="rounded-lg bg-paper px-3 py-1.5 text-sm font-semibold text-[#1e1b4b] transition-colors hover:bg-paper/85"
            >
              Open admin panel
            </Link>
          </div>
          <dl className="grid grid-cols-2 gap-y-5 md:grid-cols-4">
            {["Total users", "Server load", "Active sessions", "Server errors"].map((label) => (
              <AdminQuickStat
                key={label}
                label={label}
                value={<Skeleton className="h-6 w-10" />}
                sub={<SkeletonLine line="h-4" className="w-20" />}
              />
            ))}
          </dl>
        </section>
      )}

      <StatBand
        items={[
          { label: "Active projects", value: statValue, icon: <Briefcase />, accent: "indigo" },
          { label: "Team members", value: statValue, icon: <Users />, accent: "violet" },
          { label: "Tasks done", value: statValue, icon: <CheckCircle2 />, accent: "emerald" },
          { label: "Completion", value: statValue, icon: <TrendingUp />, accent: "amber" },
        ]}
      />

      <div className="grid grid-cols-12 items-start gap-6">
        <div className="col-span-12 space-y-6 lg:col-span-8">
          <PanelSkeleton
            title="Recent projects"
            icon={<FolderOpen size={16} />}
            action={
              <Link href="/projects" className={panelLinkClass}>
                All projects
              </Link>
            }
          >
            <RowsSkeleton rows={4} />
          </PanelSkeleton>

          <PanelSkeleton
            title="My tasks"
            icon={<ListTodo size={16} />}
            action={<Skeleton className="h-8 w-16 rounded-lg" />}
          >
            <div className="grid grid-cols-1 gap-2 px-5 pb-5 md:grid-cols-2">
              {range(4).map((i) => (
                <TaskTileSkeleton key={i} />
              ))}
            </div>
          </PanelSkeleton>

          {isAdmin && (
            <PanelSkeleton title="Recent sign-ups" icon={<UserPlus size={16} />}>
              <div className="px-5 pb-4">
                {range(2).map((i) => (
                  <div key={i} className="flex items-center justify-between gap-3 border-t border-line py-3 first:border-t-0">
                    <div className="flex items-center gap-3">
                      <Skeleton className="size-2 rounded-full" />
                      <SkeletonLine className="w-36" />
                    </div>
                    <Skeleton className="h-3 w-24" />
                  </div>
                ))}
              </div>
            </PanelSkeleton>
          )}
        </div>

        <div className="col-span-12 space-y-6 lg:col-span-4">
          {/* Your tasks: the brand card itself is fixed, only its figures load. */}
          <section className="skeleton-inverse relative overflow-hidden rounded-panel bg-brand p-6 text-paper glow-brand">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-14 -right-12 size-44 rounded-full bg-paper/20 blur-3xl"
            />
            <div className="relative">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-paper/85">Your tasks</p>
                <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-lg bg-paper/15">
                  <Target size={16} />
                </span>
              </div>
              <SkeletonLine line="mt-3 h-[1.5625rem]" className="w-40" />
              <SkeletonLine line="mt-1 h-5" className="w-48" />
              <Skeleton className="mt-5 h-2 w-full rounded-full" />
            </div>
          </section>

          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="type-wide text-[0.9375rem] font-bold text-ink">System status</p>
              <Skeleton className="h-3.5 w-24" />
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500">API response time</span>
              <Skeleton className="h-3.5 w-12" />
            </div>
          </Card>

          <PanelSkeleton title={isAdmin ? "Quick actions" : "Next up"}>
            <div className="px-5 pb-5">
              {isAdmin ? <AdminQuickActions /> : <Skeleton className="h-22 rounded-xl" />}
            </div>
          </PanelSkeleton>
        </div>
      </div>
    </LoadingPage>
  );
}
