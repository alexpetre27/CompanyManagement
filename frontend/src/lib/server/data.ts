import "server-only";
import { cache } from "react";
import { BACKEND_API_URL, backendFetchOrNull } from "@/lib/server/backend";
import { checkSpringBootBackend } from "@/lib/health-check";
import type { User, BackendUser } from "@/types/user";
import type { Project } from "@/types/project";
import type { AdminStats, DashboardData, Log } from "@/types/dashboard";

/** Public flag; false if the backend cannot be reached (the status page covers that case). */
export async function getMaintenanceMode(): Promise<boolean> {
  try {
    const res = await fetch(`${BACKEND_API_URL}/system/status`, {
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return false;
    return Boolean((await res.json())?.maintenance);
  } catch {
    return false;
  }
}

export function toUser(u: BackendUser): User {
  return {
    id: u.id,
    name: u.username,
    email: u.email,
    role: u.role,
    avatar: u.avatar ?? undefined,
    projectId: u.projectId ?? null,
    project: u.projectName ?? "",
    projectRole: u.projectRole ?? null,
    notificationsEnabled: u.notificationsEnabled ?? true,
    themePreference: u.themePreference ?? "LIGHT",
    authProvider: u.authProvider ?? "LOCAL",
  };
}

export async function getUsersServer(): Promise<User[]> {
  const users = await backendFetchOrNull<BackendUser[]>("/users");
  return (users ?? []).map(toUser);
}

/** Cached per request: the root layout (theme) and pages like Settings share one call. */
export const getCurrentUserServer = cache(async (): Promise<User | null> => {
  const user = await backendFetchOrNull<BackendUser>("/users/me");
  return user ? toUser(user) : null;
});

export async function getProjectsServer(): Promise<Project[]> {
  return (await backendFetchOrNull<Project[]>("/projects/microservices")) ?? [];
}

export async function getProjectServer(id: string): Promise<Project | null> {
  if (!/^\d+$/.test(id)) return null;
  return backendFetchOrNull<Project>(`/projects/${id}`);
}

export async function getDashboardData(): Promise<DashboardData | null> {
  return backendFetchOrNull<DashboardData>("/dashboard/summary");
}

export async function getSystemStats(): Promise<AdminStats | null> {
  return backendFetchOrNull<AdminStats>("/admin/stats");
}

/** Data for the admin console. Every number and log line comes from the backend. */
export async function getAdminDashboardData() {
  const [stats, users, health, maintenance] = await Promise.all([
    getSystemStats(),
    getUsersServer(),
    checkSpringBootBackend(),
    getMaintenanceMode(),
  ]);

  const backendService = health.find((s) => s.id === "spring-backend");
  const dbService = health.find((s) => s.id === "postgres-db");
  const backendStatus =
    backendService?.status === "operational" ? "Online" : "Offline";

  const formattedTime = new Date().toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });

  // Newest first: this page load's health check, then the sign-ups (systemEvents, currently
  // only registrations, already come newest first).
  const logs: Log[] = [
    {
      type: backendStatus === "Online" ? ("SUCCESS" as const) : ("ERROR" as const),
      msg: backendStatus === "Online" ? "API answered the health check" : "API did not answer the health check",
      time: formattedTime,
    },
    ...(stats?.systemEvents ?? []).map((e) => ({
      type: "INFO" as const,
      msg: `${e.user} signed up`,
      time: e.time,
    })),
  ];

  return {
    stats: {
      users: stats?.totalUsers ?? null,
      newUsersToday: stats?.newUsersToday ?? null,
      activeProjects: stats?.activeProjects ?? null,
      totalProjects: stats?.totalProjects ?? null,
      activeSessions: stats?.activeSessions ?? null,
      errorCount: stats?.errorCount ?? null,
      /** "load avg / CPUs", e.g. "12%". */
      serverLoad: stats?.serverLoad ?? null,
      backendStatus,
      latencyMs: backendService?.latencyMs ?? null,
      databaseUp: dbService?.status === "operational",
    },
    // Ids are sequential, so the highest ids are the newest accounts.
    recentUsers: [...users].sort((a, b) => b.id - a.id).slice(0, 5),
    logs,
    serverTime: formattedTime,
    maintenance,
  };
}
