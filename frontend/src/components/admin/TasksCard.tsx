"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Plus, ListTodo, Trash2, Loader2 } from "lucide-react";
import { TaskItemMini } from "@/components/dashboard/MiniTaskItem";
import { PanelHeader } from "@/components/Panel";
import { CreateTaskDialog } from "@/components/dashboard/CreateTaskDialog";
import { deleteTaskAction, toggleTaskAction } from "@/lib/actions/task";
import type { Task, TasksCardProps } from "@/types/dashboard";
import type { User } from "@/types/user";

interface ExtendedTasksCardProps extends TasksCardProps {
  users?: User[];
  currentUser?: { role?: string; name?: string | null };
}

export function TasksCard({ tasks, projects, users = [], currentUser }: ExtendedTasksCardProps) {
  const router = useRouter();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<Task | null>(null);

  const handleToggle = async (taskId: string) => {
    setPendingId(taskId);
    const result = await toggleTaskAction(taskId);
    setPendingId(null);
    if (!result.success) {
      toast.error(result.message);
      return;
    }
    router.refresh();
  };

  const handleDelete = async (task: Task) => {
    setDeletingId(task.id);
    const result = await deleteTaskAction(task.id);
    setDeletingId(null);
    if (!result.success) {
      toast.error(result.message);
      return;
    }
    setToDelete(null);
    toast.success("Task deleted");
    router.refresh();
  };

  return (
    <>
      <Card className="overflow-hidden">
        <PanelHeader
          title="My tasks"
          icon={<ListTodo size={16} />}
          action={
            <Button
              size="sm"
              onClick={() => setIsDialogOpen(true)}
              className="h-8 gap-1 rounded-lg px-3 text-sm font-semibold"
            >
              <Plus size={14} aria-hidden="true" /> Add
            </Button>
          }
        />

        <div className="px-5 pb-5">
          {tasks.length > 0 ? (
            // Long lists scroll inside the card instead of stretching the page.
            // New tasks scale in, deleted ones fade out and the rest close the gap.
            <ul className="relative grid max-h-112 grid-cols-1 gap-2 overflow-y-auto md:grid-cols-2">
              <AnimatePresence mode="popLayout" initial={false}>
              {tasks.map((task) => {
                const deleting = deletingId === task.id;
                return (
                  <motion.li
                    key={task.id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    className="flex items-center gap-1 rounded-xl border border-line pr-1.5 transition-colors hover:border-indigo-200 hover:bg-slate-50/70"
                  >
                    <div className="flex-1 min-w-0">
                      <TaskItemMini
                        {...task}
                        pending={pendingId === task.id || deleting}
                        onToggle={() => handleToggle(task.id)}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setToDelete(task)}
                      disabled={deleting || pendingId === task.id}
                      aria-label={`Delete task: ${task.title}`}
                      title="Delete task"
                      className="shrink-0 rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                    >
                      {deleting ? (
                        <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                      ) : (
                        <Trash2 size={14} aria-hidden="true" />
                      )}
                    </button>
                  </motion.li>
                );
              })}
              </AnimatePresence>
            </ul>
          ) : (
            <div className="flex h-45 flex-col items-center justify-center rounded-xl border border-dashed border-line bg-slate-50/60 px-4 text-center">
              <p className="text-sm font-semibold text-ink">Your list is empty</p>
              <p className="mb-4 max-w-60 text-sm text-slate-500">
                Add a task for one of the projects to start tracking your work.
              </p>
              <Button
                size="sm"
                onClick={() => setIsDialogOpen(true)}
                className="h-8 rounded-lg bg-indigo-50 px-4 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                Add a task
              </Button>
            </div>
          )}
        </div>
      </Card>

      <CreateTaskDialog
        isOpen={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        projects={projects}
        users={users}
        currentUser={currentUser}
      />

      {toDelete && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setToDelete(null)}
          title="Delete this task?"
          description={<>&ldquo;{toDelete.title}&rdquo; will be removed from your list. This can&apos;t be undone.</>}
          confirmLabel="Delete task"
          destructive
          pending={deletingId === toDelete.id}
          onConfirm={() => handleDelete(toDelete)}
        />
      )}
    </>
  );
}
