import { Card } from "@/components/ui/card";
import { checkSpringBootBackend } from "@/lib/health-check";
import { PulseDot } from "@/components/PulseDot";

export async function SystemHealthCard() {
  const healthData = await checkSpringBootBackend();
  const backend = healthData.find((s) => s.id === "spring-backend");
  const isOnline = backend?.status === "operational";

  return (
    <Card className="p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="type-wide text-[0.9375rem] font-bold text-ink">System status</h2>
        <span className="flex items-center gap-1.5">
          <PulseDot tone={isOnline ? "good" : "bad"} />
          <span className={`text-xs font-semibold ${isOnline ? "text-emerald-700" : "text-rose-700"}`}>
            {isOnline ? "Operational" : "Not responding"}
          </span>
        </span>
      </div>
      <dl className="flex items-center justify-between text-sm">
        <dt className="text-slate-500">API response time</dt>
        <dd className="font-semibold tabular-nums text-ink">
          {backend?.latencyMs != null ? `${backend.latencyMs} ms` : "-"}
        </dd>
      </dl>
    </Card>
  );
}
