import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, Briefcase, Server, ShieldCheck, UserCheck, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { PageContainer, PageHeader } from "@/components/PageContainer";
import { PanelHeader, panelLinkClass } from "@/components/Panel";
import { PulseDot } from "@/components/PulseDot";
import { StatBand, countUpValue } from "@/components/projects/StatTitle";
import { ControlPanel } from "@/components/admin/ControlPanel";
import { ActivityFeed } from "@/components/admin/ActivityFeed";
import { getAdminDashboardData } from "@/lib/server/data";
import { latencyLevel } from "@/lib/health-check";
import { cn } from "@/lib/utils";
import { PAGE_COPY } from "@/lib/page-copy";
import type { User } from "@/types/user";

export const dynamic = "force-dynamic";

const LATENCY = {
  fast: { note: "Fast", text: "text-emerald-700" },
  slow: { note: "Slow", text: "text-amber-800" },
  bad: { note: "Very slow", text: "text-rose-600" },
  unknown: { note: "Not measured", text: "text-slate-500" },
} as const;

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const role = session.user.role || "USER";
  if (role !== "ADMIN") notFound();

  const { stats, recentUsers, logs, serverTime, maintenance } = await getAdminDashboardData();
  const isOnline = stats.backendStatus === "Online";
  const errors = stats.errorCount ?? 0;

  return (
    <PageContainer className="pb-10">
      <PageHeader
        title={PAGE_COPY.admin.title}
        description={PAGE_COPY.admin.description}
        actions={
          <span
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold",
              isOnline ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-rose-200 bg-rose-50 text-rose-700",
            )}
          >
            <PulseDot tone={isOnline ? "good" : "bad"} />
            {isOnline ? "API online" : "API not responding"}
          </span>
        }
      />

      <StatBand
        items={[
          {
            label: "Total users",
            value: stats.users ?? "-",
            hint: stats.newUsersToday != null ? `+${stats.newUsersToday} today` : undefined,
            icon: <Users />,
            accent: "violet",
          },
          {
            label: "Active projects",
            value: stats.activeProjects ?? "-",
            hint: stats.totalProjects != null ? `of ${stats.totalProjects} total` : undefined,
            icon: <Briefcase />,
            accent: "indigo",
          },
          {
            label: "Signed in now",
            value: stats.activeSessions ?? "-",
            hint: "Active sessions",
            icon: <UserCheck />,
            accent: "emerald",
          },
          {
            label: "Server errors",
            value: stats.errorCount ?? "-",
            hint: "Since start-up",
            icon: <AlertTriangle />,
            accent: errors > 0 ? "amber" : "slate",
            tone: errors > 0 ? "bad" : "default",
          },
        ]}
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <RecentUsers users={recentUsers} />
          <ActivityFeed logs={logs} />
        </div>

        <div className="space-y-6 lg:col-span-5">
          <ControlPanel maintenance={maintenance} />
          <ServerPanel
            latencyMs={stats.latencyMs}
            databaseUp={stats.databaseUp}
            serverLoad={stats.serverLoad}
            checkedAt={serverTime}
          />
        </div>
      </div>
    </PageContainer>
  );
}

/** The newest accounts, with who they are, where they work and what they can do. */
function RecentUsers({ users }: { users: User[] }) {
  return (
    <Card>
      <PanelHeader
        title="Recent users"
        icon={<Users size={16} />}
        action={
          <Link href="/users" className={panelLinkClass}>
            Manage team
          </Link>
        }
      />
      {users.length > 0 ? (
        <ul className="px-2 pb-2">
          {users.map((u) => {
            const name = u.name || u.email || "Unknown user";
            return (
              <li key={u.id} className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-slate-50">
                <Avatar className="size-9 rounded-lg">
                  {u.avatar && <AvatarImage src={u.avatar} alt="" className="object-cover" />}
                  <AvatarFallback className="rounded-lg bg-violet-50 text-sm font-bold text-violet-700 dark:text-violet-300">
                    {name.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">{name}</p>
                  {u.email && u.email !== name && <p className="truncate text-xs text-slate-500">{u.email}</p>}
                </div>
                <span
                  className={cn("hidden max-w-40 truncate text-xs sm:block", u.project ? "text-slate-600" : "text-slate-400")}
                >
                  {u.project || "No project"}
                </span>
                <RolePill role={u.role} />
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="px-5 pb-6 text-sm text-slate-500">No accounts yet.</p>
      )}
    </Card>
  );
}

function RolePill({ role }: { role: string }) {
  const isAdmin = role?.replace(/^ROLE_/, "") === "ADMIN";
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
        isAdmin ? "bg-indigo-50 text-indigo-700" : "bg-slate-100 text-slate-600",
      )}
    >
      {isAdmin && <ShieldCheck size={12} aria-hidden="true" />}
      {isAdmin ? "Admin" : "Member"}
    </span>
  );
}

/** How the server is doing right now, with a link to the full status page. */
function ServerPanel({
  latencyMs,
  databaseUp,
  serverLoad,
  checkedAt,
}: {
  latencyMs: number | null;
  databaseUp: boolean;
  serverLoad: string | null;
  checkedAt: string;
}) {
  const latency = LATENCY[latencyLevel(latencyMs)];
  const load = serverLoad != null ? Number.parseFloat(serverLoad) : Number.NaN;
  const loadPct = Number.isFinite(load) ? Math.min(100, Math.max(0, load)) : null;
  const loadColor = loadPct == null ? "" : loadPct >= 90 ? "bg-rose-500" : loadPct >= 70 ? "bg-amber-500" : "bg-brand";

  return (
    <Card>
      <PanelHeader
        title="Server"
        icon={<Server size={16} />}
        action={
          <Link href="/status" className={panelLinkClass}>
            Full status
          </Link>
        }
      />
      <dl className="px-5 pb-5 text-sm">
        <div className="flex items-baseline justify-between gap-4 py-2.5">
          <dt className="text-slate-500">Response time</dt>
          <dd className="flex items-baseline gap-2">
            <span className={cn("text-xs font-semibold", latency.text)}>{latency.note}</span>
            <span className="font-semibold tabular-nums text-ink">{latencyMs != null ? `${latencyMs} ms` : "-"}</span>
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-line py-2.5">
          <dt className="text-slate-500">Database</dt>
          <dd className="flex items-center gap-2 font-semibold text-ink">
            <PulseDot tone={databaseUp ? "good" : "bad"} />
            {databaseUp ? "Connected" : "Disconnected"}
          </dd>
        </div>
        {/* A grid, so the meter can sit under the value while dt/dd stay direct children. */}
        <div className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 border-t border-line py-2.5">
          <dt className="text-slate-500">Server load</dt>
          <dd className="font-semibold tabular-nums text-ink">
            {loadPct != null ? countUpValue(`${Math.round(loadPct)}%`) : "-"}
          </dd>
          {loadPct != null && (
            <dd className="col-span-2 mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
              {/* At least a sliver, so an idle server still shows a bar. */}
              <span
                className={cn("block h-full rounded-full animate-meter", loadColor)}
                style={{ width: `${Math.max(loadPct, 2)}%`, animationDelay: "250ms" }}
              />
            </dd>
          )}
        </div>
        <div className="flex items-baseline justify-between gap-4 border-t border-line pt-2.5">
          <dt className="text-slate-500">Last checked</dt>
          <dd className="font-semibold tabular-nums text-ink">{checkedAt}</dd>
        </div>
      </dl>
    </Card>
  );
}
