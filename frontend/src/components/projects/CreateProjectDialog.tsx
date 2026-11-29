"use client";

import { useState, useEffect, useId } from "react";
import { useRouter } from "next/navigation";
import { User } from "@/types/user";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Plus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { getMembersAction, createProjectAction } from "@/lib/actions/project";
import {
  EMPTY_PROJECT_FORM,
  ProjectFormFields,
  formToPayload,
  validateProjectForm,
} from "@/components/projects/ProjectFormFields";

interface CreateProjectDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  isAdmin: boolean;
}

/**
 * People can belong to one project at a time, so only people without a project are offered here.
 * Moving someone between projects happens on the Team page, where it is visible.
 */
function isAvailable(user: User): boolean {
  return user.projectId == null && user.role !== "ADMIN";
}

export function CreateProjectDialog({ isOpen, onOpenChange, isAdmin }: CreateProjectDialogProps) {
  const router = useRouter();
  const idPrefix = useId();
  const [isSubmitting, setIsSubmitting] = useState(false);
  // null = not loaded yet; fetched the first time the dialog opens.
  const [members, setMembers] = useState<User[] | null>(null);
  const isLoadingMembers = isOpen && isAdmin && members === null;
  const availableMembers = (members ?? []).filter(isAvailable);

  const [form, setForm] = useState(EMPTY_PROJECT_FORM);
  const [teamMembers, setTeamMembers] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen || !isAdmin || members !== null) return;
    let cancelled = false;
    getMembersAction()
      .then((data) => !cancelled && setMembers(data || []))
      .catch(() => !cancelled && setMembers([]));
    return () => {
      cancelled = true;
    };
  }, [isOpen, isAdmin, members]);

  const setMember = (memberName: string, checked: boolean) => {
    setTeamMembers((prev) =>
      checked ? [...prev.filter((m) => m !== memberName), memberName] : prev.filter((m) => m !== memberName),
    );
  };

  const handleCreateProject = async () => {
    const error = validateProjectForm(form);
    if (error) {
      toast.error(error);
      return;
    }

    setIsSubmitting(true);
    const result = await createProjectAction({ ...formToPayload(form), teamMembers });
    setIsSubmitting(false);

    if (!result.success) {
      toast.error(result.message);
      return;
    }
    toast.success("Project created");
    setForm(EMPTY_PROJECT_FORM);
    setTeamMembers([]);
    // Assignments changed; load the list again next time.
    setMembers(null);
    onOpenChange(false);
    router.refresh();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl border-none shadow-2xl p-0 overflow-hidden">
        <div className="flex flex-col h-full">
          <DialogHeader className="border-b border-line bg-slate-50/60 p-6 pb-4">
            <DialogTitle className="type-wide flex items-center gap-2 text-lg font-bold text-ink">
              <span aria-hidden="true" className="rounded-lg bg-indigo-50 p-1.5 text-indigo-600">
                <Plus className="size-4" />
              </span>
              New project
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-500">
              Add a project and choose who works on it.
            </DialogDescription>
          </DialogHeader>

          <div className="p-6 space-y-4 max-h-[65vh] overflow-y-auto">
            <ProjectFormFields value={form} onChange={setForm} />

            <fieldset className="space-y-2">
              <legend className="mb-1 text-sm font-semibold">Team members</legend>
              <p className="text-xs text-slate-500">
                Only people who aren&apos;t on a project yet are listed. To move someone, remove them from
                their project on the Team page first.
              </p>
              <div className="max-h-40 space-y-1 overflow-y-auto rounded-xl border border-line bg-slate-50/60 p-2">
                {isLoadingMembers ? (
                  <div className="flex items-center justify-center py-4 text-slate-500 gap-2" role="status">
                    <Loader2 className="animate-spin w-4 h-4" aria-hidden="true" />
                    <span className="text-xs">Loading people…</span>
                  </div>
                ) : availableMembers.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-500">
                    Everyone is already on a project. You can add people to this project later.
                  </p>
                ) : (
                  availableMembers.map((member) => {
                    const checkboxId = `${idPrefix}-member-${member.id}`;
                    return (
                      <div
                        key={member.id}
                        className="flex items-center gap-3 p-2 rounded-lg bg-white border border-transparent hover:border-slate-200"
                      >
                        <Checkbox
                          id={checkboxId}
                          checked={teamMembers.includes(member.name)}
                          onCheckedChange={(checked) => setMember(member.name, checked === true)}
                        />
                        <Label
                          htmlFor={checkboxId}
                          className="flex-1 flex justify-between items-center gap-2 cursor-pointer"
                        >
                          <span className="text-sm font-bold text-slate-700">{member.name}</span>
                          <span className="text-xs text-slate-500 truncate">{member.email}</span>
                        </Label>
                      </div>
                    );
                  })
                )}
              </div>
            </fieldset>
          </div>

          <DialogFooter className="border-t border-line bg-slate-50/60 p-6 pt-4">
            <Button variant="ghost" onClick={() => onOpenChange(false)} className="text-sm">
              Cancel
            </Button>
            <Button
              className="h-9 px-5"
              onClick={handleCreateProject}
              disabled={isSubmitting}
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Create Project
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
