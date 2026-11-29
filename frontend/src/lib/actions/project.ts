"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { backendFetch, toActionResult } from "@/lib/server/backend";
import { getUsersServer } from "@/lib/server/data";
import type { CreateProjectPayload, Project, UpdateProjectPayload } from "@/types/project";

export async function getMembersAction() {
  return getUsersServer();
}

function revalidateProjects(id?: number) {
  revalidatePath("/projects");
  if (id != null) revalidatePath(`/projects/${id}`);
  revalidatePath("/");
}

export async function createProjectAction(payload: CreateProjectPayload) {
  const result = await toActionResult(
    () =>
      backendFetch<{ id: number }>("/projects/create", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    "Project created",
  );
  if (result.success) revalidateProjects();
  return result;
}

export async function updateProjectAction(id: number, payload: UpdateProjectPayload) {
  if (!Number.isInteger(id) || id <= 0) {
    return { success: false as const, message: "Invalid project." };
  }
  const result = await toActionResult(
    () =>
      backendFetch<Project>(`/projects/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      }),
    "Project updated",
  );
  if (result.success) revalidateProjects(id);
  return result;
}

/**
 * Deletes the project and, on success, redirects to /projects (the details page
 * it is called from would 404 if it were re-rendered). Only failures are returned.
 */
export async function deleteProjectAction(id: number) {
  if (!Number.isInteger(id) || id <= 0) {
    return { success: false as const, message: "Invalid project." };
  }
  const result = await toActionResult(
    () => backendFetch<void>(`/projects/${id}`, { method: "DELETE" }),
    "Project deleted",
  );
  if (!result.success) return result;

  revalidateProjects(id);
  // Former members are now unassigned.
  revalidatePath("/users");
  redirect("/projects");
}
