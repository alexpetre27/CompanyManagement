import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import {
  Briefcase,
  Users,
  CheckCircle2,
  TrendingUp,
  FolderOpen,
  CalendarDays,
  ShieldCheck,
  UserPlus,
  Coffee,
  Target,
} from "lucide-react";
import { PageContainer } from "@/components/PageContainer";
import { PanelHeader, panelLinkClass } from "@/components/Panel";
import { ProjectRow } from "@/components/projects/RowProject";
import { TasksCard } from "@/components/admin/TasksCard";
import { StatBand } from "@/components/projects/StatTitle";
import { AdminQuickActions, AdminQuickStat } from "@/components/dashboard/OverviewParts";
import { SystemHealthCard } from "@/components/status/SystemHealthCard";
import {
  getDashboardData,
  getProjectsServer,
  getSystemStats,
  getUsersServer,
} from "@/lib/server/data";
import type { SystemEvent, Task } from "@/types/dashboard";

interface SessionUser {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role?: string;
  id?: string;
}

/** Above this many tasks the meter stops drawing one segment per task and becomes a plain bar. */
const MAX_SEGMENTS = 24;

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const user = session.user as SessionUser;
  const isAdmin = user.role === "ADMIN";

  // The user list only feeds the assignee picker, which is admin-only.
  const [dashboardData, projects, users, adminStats] = await Promise.all([
    getDashboardData(),
    getProjectsServer(),
    isAdmin ? getUsersServer() : Promise.resolve([]),
    isAdmin ? getSystemStats() : Promise.resolve(null),
  ]);

  const data = dashboardData || {
    user: { name: user.name || "User", email: "", image: null },
    stats: {
      activeProjects: 0,
      teamMembers: 0,
      completedTasks: 0,
      productivity: 0,
    },
    recentProjects: [],
    todayTasks: [],
  };

  const firstName = data.user.name ? data.user.name.split(" ")[0] : "User";
  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  // Tasks have no dates: these are all of the user's tasks, not today's.
  const tasks: Task[] = data.todayTasks ?? [];
  const completedTasksCount = data.stats.completedTasks;
  const totalTasksCount = tasks.length;
  const openTasks = tasks.filter((t) => !t.isCompleted);
  const openProjects = new Set(openTasks.map((t) => t.projectName)).size;
  const productivity = Math.min(100, Math.max(0, data.stats.productivity));

  const summary =
    totalTasksCount === 0
      ? "Nothing on your task list yet."
      : openTasks.length === 0
        ? "Everything on your list is done."
        : `${openTasks.length} open ${openTasks.length === 1 ? "task" : "tasks"} across ${openProjects} ${
            openProjects === 1 ? "project" : "projects"
          }.`;
  const progressHeadline =
    totalTasksCount === 0
      ? "No tasks yet"
      : `${completedTasksCount} of ${totalTasksCount} ${totalTasksCount === 1 ? "task" : "tasks"} done`;
  const progressDetail =
    totalTasksCount === 0
      ? "Add a task to start tracking your work."
      : completedTasksCount === totalTasksCount
        ? "Everything on your list is done."
        : `${totalTasksCount - completedTasksCount} still open.`;
  const nextPriorityTask = openTasks[0];
  // Done tasks fill the meter from the left.
  const segments = [...tasks].sort((a, b) => Number(b.isCompleted) - Number(a.isCompleted));

  return (
    <PageContainer className="gap-8 pb-10">
      <header className="flex flex-col gap-3 pt-2 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="type-display text-[2.25rem] leading-[1.05] text-ink md:text-[2.75rem] break-words">
            Hello, <span className="text-brand">{firstName}</span>!
          </h1>
          <p className="mt-2 text-[0.9375rem] text-slate-500">{summary}</p>
        </div>
        <p className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full border border-line bg-white px-3.5 py-1.5 text-sm font-semibold text-slate-600 elevate">
          <CalendarDays size={15} aria-hidden="true" className="text-indigo-600" />
          {today}
        </p>
      </header>

      {isAdmin && adminStats && (
        <section aria-labelledby="admin-overview-heading" className="rounded-panel bg-night p-6 text-paper">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2
              id="admin-overview-heading"
              className="type-wide flex items-center gap-2 text-[0.9375rem] font-bold text-paper"
            >
              <ShieldCheck size={16} className="text-emerald-300" aria-hidden="true" />
              Admin overview
            </h2>
            <Link
              href="/admin"
              className="rounded-lg bg-paper px-3 py-1.5 text-sm font-semibold text-[#1e1b4b] transition-colors hover:bg-paper/85"
            >
              Open admin panel
            </Link>
          </div>
          <dl className="grid grid-cols-2 gap-y-5 md:grid-cols-4">
            <AdminQuickStat label="Total users" value={adminStats.totalUsers} sub={`+${adminStats.newUsersToday} today`} />
            <AdminQuickStat label="Server load" value={adminStats.serverLoad} sub="load avg / CPUs" />
            <AdminQuickStat label="Active sessions" value={adminStats.activeSessions} sub="Currently online" />
            <AdminQuickStat
              label="Server errors"
              value={adminStats.errorCount}
              sub={adminStats.errorCount === 0 ? "None since start-up" : "Since start-up"}
              alert={adminStats.errorCount > 0}
            />
          </dl>
        </section>
      )}

      <StatBand
        items={[
          { label: "Active projects", value: data.stats.activeProjects, icon: <Briefcase />, accent: "indigo" },
          { label: "Team members", value: data.stats.teamMembers, icon: <Users />, accent: "violet" },
          { label: "Tasks done", value: data.stats.completedTasks, icon: <CheckCircle2 />, accent: "emerald" },
          { label: "Completion", value: `${data.stats.productivity}%`, icon: <TrendingUp />, accent: "amber" },
        ]}
      />

      <div className="grid grid-cols-12 items-start gap-6">
        <div className="col-span-12 space-y-6 lg:col-span-8">
          <Card className="overflow-hidden">
            <PanelHeader
              title="Recent projects"
              icon={<FolderOpen size={16} />}
              action={
                <Link href="/projects" className={panelLinkClass}>
                  All projects
                </Link>
              }
            />
            <div className="px-2 pb-2">
              {data.recentProjects?.length > 0 ? (
                <ul>
                  {data.recentProjects.map((p) => (
                    <li key={p.id}>
                      <ProjectRow {...p} />
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="m-1 mb-2 flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-slate-50/60 py-8 text-slate-500">
                  <span className="mb-1 text-sm font-medium">No projects yet</span>
                  <Link href="/projects" className="text-sm font-semibold text-indigo-600 hover:underline">
                    Go to Projects
                  </Link>
                </div>
              )}
            </div>
          </Card>

          <TasksCard tasks={tasks} projects={projects || []} users={users || []} currentUser={user} />

          {isAdmin && adminStats?.systemEvents && (
            <Card>
              <PanelHeader title="Recent sign-ups" icon={<UserPlus size={16} />} />
              <ul className="px-5 pb-4">
                {adminStats.systemEvents.map((event: SystemEvent) => (
                  <li
                    key={event.id}
                    className="flex items-center justify-between gap-3 border-t border-line py-3 text-sm first:border-t-0"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-emerald-500" />
                      <span className="truncate font-semibold text-slate-700">{event.user}</span>
                      <span className="text-xs text-slate-500">signed up</span>
                    </span>
                    <span className="text-xs tabular-nums text-slate-500">{event.time}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        <div className="col-span-12 space-y-6 lg:col-span-4">
          {/* The page's one bold element: your own progress, on the brand gradient. */}
          <section
            aria-labelledby="progress-heading"
            className="relative overflow-hidden rounded-panel bg-brand p-6 text-paper glow-brand"
          >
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
              <h2 id="progress-heading" className="type-wide mt-3 text-xl font-bold leading-tight">
                {progressHeadline}
              </h2>
              <p className="mt-1 text-sm text-paper/85">{progressDetail}</p>
              <div
                className="mt-5 flex h-2 gap-1"
                role="progressbar"
                aria-label="Tasks done"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={productivity}
              >
                {totalTasksCount > 0 && totalTasksCount <= MAX_SEGMENTS ? (
                  // One segment per task: the meter shows how many things there are, not only a ratio.
                  // Done segments fill in one after another when the page loads.
                  segments.map((t, i) => (
                    <span key={t.id} className="h-full flex-1 overflow-hidden rounded-full bg-paper/25">
                      {t.isCompleted && (
                        <span
                          className="block h-full rounded-full bg-paper animate-meter"
                          style={{ animationDelay: `${150 + i * 70}ms` }}
                        />
                      )}
                    </span>
                  ))
                ) : (
                  <span className="h-full flex-1 overflow-hidden rounded-full bg-paper/25">
                    <span
                      className="block h-full rounded-full bg-paper animate-meter"
                      style={{ width: `${productivity}%`, animationDelay: "150ms" }}
                    />
                  </span>
                )}
              </div>
            </div>
          </section>

          <SystemHealthCard />

          <Card>
            <PanelHeader title={isAdmin ? "Quick actions" : "Next up"} />
            <div className="px-5 pb-5">
              {isAdmin ? (
                <AdminQuickActions />
              ) : nextPriorityTask ? (
                <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-3.5">
                  <p className="text-xs font-semibold text-indigo-700">{nextPriorityTask.projectName}</p>
                  <p className="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-slate-700">
                    {nextPriorityTask.title}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-5 text-center">
                  <span className="mb-2 flex size-10 items-center justify-center rounded-full bg-emerald-50">
                    <Coffee size={18} className="text-emerald-600" aria-hidden="true" />
                  </span>
                  <p className="text-sm font-semibold text-slate-700">No open tasks</p>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}

