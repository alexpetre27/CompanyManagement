import { MONITORING_CONFIG } from "@/config/monitoring";

/** Only what was actually measured: whether the component answered, and how fast the API did. */
export interface ServiceHealth {
  id: string;
  name: string;
  type: string;
  status: "operational" | "degraded" | "downtime";
  /** Measured round trip in milliseconds; null when nothing was measured. */
  latencyMs: number | null;
}

/** Latency bands used for colouring: under 200 ms is fast, under 1 s is slow, above that is a problem. */
export function latencyLevel(ms: number | null): "fast" | "slow" | "bad" | "unknown" {
  if (ms == null) return "unknown";
  if (ms < 200) return "fast";
  if (ms < 1000) return "slow";
  return "bad";
}

export async function checkSpringBootBackend(): Promise<ServiceHealth[]> {
  const start = performance.now();
  const url = `${MONITORING_CONFIG.springBootUrl}/actuator/health`;

  try {
    const res = await fetch(url, {
      method: "GET",
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    const latencyMs = Math.round(performance.now() - start);

    // Spring answers 503 with a JSON body when a component (e.g. the DB) is down.
    const data = await res.json().catch(() => null);
    if (!data?.status) throw new Error(`Unexpected health response (HTTP ${res.status})`);

    const db = data.components?.db;
    return [
      {
        id: "spring-backend",
        name: "Spring Boot API",
        type: "Core Backend",
        status: data.status === "UP" ? "operational" : "degraded",
        latencyMs,
      },
      {
        id: "postgres-db",
        name: "PostgreSQL Database",
        type: "Database",
        // The DB is checked by the API, so it has no latency of its own here.
        status: db?.status === "UP" ? "operational" : "downtime",
        latencyMs: null,
      },
    ];
  } catch (error) {
    console.error(`Health check failed for ${url}:`, error);
    return [
      { id: "spring-backend", name: "Spring Boot API", type: "Core Backend", status: "downtime", latencyMs: null },
      { id: "postgres-db", name: "PostgreSQL Database", type: "Database", status: "downtime", latencyMs: null },
    ];
  }
}

export async function checkExternalUrl(service: {
  id: string;
  name: string;
  type: string;
  url: string;
}): Promise<ServiceHealth> {
  const start = performance.now();
  try {
    const res = await fetch(service.url, {
      method: "HEAD",
      signal: AbortSignal.timeout(3000),
    });
    return {
      id: service.id,
      name: service.name,
      type: service.type,
      status: res.ok ? "operational" : "downtime",
      latencyMs: Math.round(performance.now() - start),
    };
  } catch {
    return { id: service.id, name: service.name, type: service.type, status: "downtime", latencyMs: null };
  }
}

export async function getAllServiceHealth(): Promise<ServiceHealth[]> {
  const [internal, external] = await Promise.all([
    checkSpringBootBackend(),
    Promise.all(MONITORING_CONFIG.externalServices.map((s) => checkExternalUrl(s))),
  ]);
  return [...internal, ...external];
}
