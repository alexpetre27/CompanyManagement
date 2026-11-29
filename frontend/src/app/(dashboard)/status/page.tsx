import { auth } from "@/auth";
import { notFound, redirect } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Activity, Server, Database, CheckCircle2, XCircle, RefreshCw } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/PageContainer";
import { PanelHeader } from "@/components/Panel";
import { AutoRefresh } from "@/components/status/AutoRefresh";
import { PulseDot } from "@/components/PulseDot";
import { PAGE_COPY } from "@/lib/page-copy";
import { getAllServiceHealth, latencyLevel, type ServiceHealth } from "@/lib/health-check";

const LATENCY_STYLE = {
  fast: { text: "text-emerald-700", note: "Fast" },
  slow: { text: "text-amber-800", note: "Slow" },
  bad: { text: "text-rose-700", note: "Very slow" },
  unknown: { text: "text-slate-500", note: "Not measured" },
} as const;

function formatLatency(ms: number | null): string {
  return ms == null ? "-" : `${ms} ms`;
}

export default async function StatusPage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user?.role !== "ADMIN") notFound();

  const services = await getAllServiceHealth();
  const issues = services.filter((s: ServiceHealth) => s.status !== "operational").length;
  const dbService = services.find((s: ServiceHealth) => s.type === "Database");
  const apiService = services.find((s: ServiceHealth) => s.type === "Core Backend");
  const apiUp = apiService?.status === "operational";
  const dbUp = dbService?.status === "operational";
  const latency = LATENCY_STYLE[latencyLevel(apiService?.latencyMs ?? null)];
  const checkedAt = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  return (
    <PageContainer className="pb-10">
      <AutoRefresh intervalMs={15000} />

      <PageHeader
        title={PAGE_COPY.status.title}
        meta={
          issues === 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <PulseDot tone="good" className="size-1.5" />
              Operational
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">
              <PulseDot tone="bad" className="size-1.5" />
              {issues === 1 ? "1 issue" : `${issues} issues`}
            </span>
          )
        }
        description={`Checked at ${checkedAt}. Updates every 15 seconds while this tab is open.`}
        actions={
          <form
            action={async () => {
              "use server";
              redirect("/status");
            }}
          >
            <Button variant="outline" className="h-9 rounded-lg border-line bg-white px-4">
              <RefreshCw size={14} aria-hidden="true" /> Check now
            </Button>
          </form>
        }
      />

      <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6">
        <Card className="flex-row items-center justify-between gap-4 p-5 md:p-6">
          <div className="flex min-w-0 items-center gap-4">
            <span
              aria-hidden="true"
              className={`rounded-xl p-3 ${apiUp ? "bg-indigo-50 text-indigo-600" : "bg-rose-50 text-rose-600"}`}
            >
              <Server size={24} />
            </span>
            <div>
              <p className="text-sm font-medium text-slate-500">Core Backend</p>
              <p className="type-display text-2xl text-ink">{apiUp ? "Online" : "Offline"}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs font-medium text-slate-500">Response time</p>
            <p className={`text-lg font-bold tabular-nums ${latency.text}`}>
              {formatLatency(apiService?.latencyMs ?? null)}
            </p>
            <p className={`text-xs font-medium ${latency.text}`}>{latency.note}</p>
          </div>
        </Card>

        <Card className="flex-row items-center gap-4 p-5 md:p-6">
          <span
            aria-hidden="true"
            className={`rounded-xl p-3 ${dbUp ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"}`}
          >
            <Database size={24} />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-500">Database</p>
            <p className="type-display text-2xl text-ink">{dbUp ? "Connected" : "Disconnected"}</p>
            <p className="text-xs text-slate-500">As reported by the API&apos;s health check</p>
          </div>
        </Card>
      </div>

      <Card className="w-full overflow-hidden">
        <PanelHeader title="Components" icon={<Activity size={16} />} className="border-b border-line pb-4" />
        <ul className="divide-y divide-line">
          {services.map((s: ServiceHealth) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div className="flex items-center gap-3.5">
                {s.status === "operational" ? (
                  <CheckCircle2 size={18} className="text-emerald-600" aria-hidden="true" />
                ) : (
                  <XCircle size={18} className="text-rose-600" aria-hidden="true" />
                )}
                <div>
                  <p className="text-sm font-semibold text-ink">{s.name}</p>
                  <p className="text-xs text-slate-500">{s.type}</p>
                </div>
              </div>
              <div className="flex items-center gap-6">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.status === "operational" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}
                >
                  {s.status}
                </span>
                <span className="w-16 text-right text-sm font-semibold tabular-nums text-slate-500">
                  {formatLatency(s.latencyMs)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </PageContainer>
  );
}
