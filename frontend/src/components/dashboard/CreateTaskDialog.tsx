"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createTaskAction } from "@/lib/actions/task";
import { User } from "@/types/user";
import { cn } from "@/lib/utils";
import { themeConfig, DifficultyLevel, CreateTaskDialogProps } from "@/types/dashboard";
import { DifficultySelector } from "@/components/dashboard/DifficultySelector";

const EMPTY_FORM = {
  title: "",
  projectId: "",
  difficulty: "LOW" as DifficultyLevel,
  assigneeId: "",
};

const SELECT_CLASS =
  "w-full h-12 px-3 rounded-2xl bg-white border border-slate-200 shadow-sm text-sm font-semibold text-slate-700 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100";

interface ExtendedProps extends CreateTaskDialogProps {
  users: User[];
  currentUser?: { role?: string; name?: string | null };
}

export function CreateTaskDialog({ isOpen, onOpenChange, projects, users, currentUser }: ExtendedProps) {
  const router = useRouter();
  const id = useId();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);

  const isAdmin = currentUser?.role === "ADMIN";
  const currentTheme = themeConfig[formData.difficulty];

  // Reset when the dialog closes, so it always opens empty.
  const handleOpenChange = (open: boolean) => {
    if (!open) setFormData(EMPTY_FORM);
    onOpenChange(open);
  };

  // The default option ("Me") already covers the current user.
  const myName = currentUser?.name?.toLowerCase();
  const otherUsers = users.filter((u) => u.name.toLowerCase() !== myName);
  const selectedUser = otherUsers.find((u) => u.id.toString() === formData.assigneeId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.projectId) {
      toast.error("Add a title and choose a project.");
      return;
    }

    setLoading(true);
    const result = await createTaskAction({
      title: formData.title.trim(),
      projectId: Number(formData.projectId),
      difficulty: formData.difficulty,
      assigneeId: isAdmin && selectedUser ? selectedUser.id : null,
    });
    setLoading(false);

    if (!result.success) {
      toast.error(result.message || "Could not add the task.");
      return;
    }
    if (isAdmin && selectedUser) {
      // The task lands in the assignee's list, so it will not show up on this dashboard.
      toast.success(
        `Task assigned to ${selectedUser.name || selectedUser.email}. It appears in their task list, not yours.`,
      );
    } else {
      toast.success("Task added");
    }
    handleOpenChange(false);
    router.refresh();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-115 p-0 overflow-hidden border-none shadow-2xl">
        <div className={`relative h-full w-full bg-white p-6 md:p-8 bg-linear-to-br ${currentTheme.gradient}`}>
          <DialogHeader className="mb-6">
            <DialogTitle className="type-display text-2xl text-ink flex items-center gap-3">
              <span
                aria-hidden="true"
                className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center shadow-sm",
                  currentTheme.bg,
                  currentTheme.accent,
                )}
              >
                <currentTheme.icon size={20} />
              </span>
              New task
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            <div className="space-y-2">
              <Label htmlFor={`${id}-title`} className="text-sm font-bold text-slate-700 pl-1">
                What needs to be done?
              </Label>
              <Input
                id={`${id}-title`}
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. Update API documentation"
                required
                className="h-14 px-4 rounded-2xl bg-white/80 border-slate-200 shadow-sm text-lg font-semibold text-slate-700 placeholder:text-slate-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
              />
            </div>

            <div className={cn("grid gap-4", isAdmin ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1")}>
              <div className="space-y-2">
                <Label htmlFor={`${id}-project`} className="text-sm font-bold text-slate-700 pl-1">
                  Project
                </Label>
                <select
                  id={`${id}-project`}
                  value={formData.projectId}
                  onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
                  required
                  className={SELECT_CLASS}
                >
                  <option value="" disabled>
                    Choose a project
                  </option>
                  {projects.map((project) => (
                    <option key={project.id} value={String(project.id)}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </div>

              {isAdmin && (
                <div className="space-y-2">
                  <Label htmlFor={`${id}-assignee`} className="text-sm font-bold text-slate-700 pl-1">
                    Assignee
                  </Label>
                  <select
                    id={`${id}-assignee`}
                    value={formData.assigneeId}
                    onChange={(e) => setFormData({ ...formData, assigneeId: e.target.value })}
                    className={SELECT_CLASS}
                  >
                    <option value="">Me</option>
                    {otherUsers.map((user) => (
                      <option key={user.id} value={String(user.id)}>
                        {user.name || user.email}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <DifficultySelector
              value={formData.difficulty}
              onChange={(level) => setFormData({ ...formData, difficulty: level })}
            />

            <DialogFooter className="pt-4 gap-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => handleOpenChange(false)}
                className="flex-1 h-11 rounded-lg text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className={cn("flex-1 h-11 rounded-lg text-white", currentTheme.button)}
              >
                {loading && <Loader2 className="animate-spin" aria-hidden="true" />}
                Create Task
              </Button>
            </DialogFooter>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
