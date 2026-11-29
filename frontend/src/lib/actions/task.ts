"use server";

import { revalidatePath } from "next/cache";
import { backendFetch, toActionResult } from "@/lib/server/backend";
import type { DifficultyLevel } from "@/types/dashboard";

export interface CreateTaskInput {
  title: string;
  projectId: number;
  difficulty: DifficultyLevel;
  assigneeId?: number | null;
}

export async function createTaskAction(input: CreateTaskInput) {
  const result = await toActionResult(
    () => backendFetch<{ id: number }>("/tasks", { method: "POST", body: JSON.stringify(input) }),
    "Task created",
  );
  if (result.success) revalidatePath("/");
  return result;
}

export async function toggleTaskAction(taskId: string) {
  const result = await toActionResult(() =>
    backendFetch<{ id: number; isCompleted: boolean }>(`/tasks/${encodeURIComponent(taskId)}/toggle`, {
      method: "PATCH",
    }),
  );
  if (result.success) revalidatePath("/");
  return result;
}

/** DELETE /tasks/{id}: 204 on success, 404 when the task is not the caller's. */
export async function deleteTaskAction(taskId: string) {
  const result = await toActionResult(
    () =>
      backendFetch<void>(`/tasks/${encodeURIComponent(String(taskId))}`, {
        method: "DELETE",
      }),
    "Task deleted",
  );
  if (result.success) revalidatePath("/");
  return result;
}
