"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Pencil, Trash2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  ProjectFormFields,
  formToPayload,
  projectToForm,
  validateProjectForm,
  type ProjectFormState,
} from "@/components/projects/ProjectFormFields";
import { deleteProjectAction, updateProjectAction } from "@/lib/actions/project";
import {
  PROJECT_STATUSES,
  type EditableProjectStatus,
  type Project,
} from "@/types/project";

/** Next.js signals redirect() from a server action by rejecting with a NEXT_REDIRECT error. */
function isRedirectError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof error.digest === "string" &&
    error.digest.startsWith("NEXT_REDIRECT")
  );
}

const STATUS_LABELS: Record<EditableProjectStatus, string> = {
  ACTIVE: "Active",
  ON_HOLD: "On hold",
  COMPLETED: "Completed",
};

function toEditableStatus(status: string | null | undefined): EditableProjectStatus {
  const upper = (status || "").toUpperCase();
  return (PROJECT_STATUSES as readonly string[]).includes(upper)
    ? (upper as EditableProjectStatus)
    : "ACTIVE";
}

/** Admin-only Edit / Delete buttons for the project details page. */
export function ProjectAdminActions({ project }: { project: Project }) {
  const router = useRouter();

  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState<ProjectFormState>(() => projectToForm(project));
  const [status, setStatus] = useState<EditableProjectStatus>(() =>
    toEditableStatus(project.status),
  );
  const [saving, setSaving] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const openEdit = () => {
    // Always start from the latest saved values.
    setForm(projectToForm(project));
    setStatus(toEditableStatus(project.status));
    setEditOpen(true);
  };

  const handleSave = async () => {
    // Existing projects may have no port; an empty field keeps it empty.
    const error = validateProjectForm(form, { portOptional: true });
    if (error) {
      toast.error(error);
      return;
    }
    setSaving(true);
    const result = await updateProjectAction(project.id, {
      ...formToPayload(form),
      port: form.port.trim() === "" ? null : Number(form.port),
      status,
    });
    setSaving(false);
    if (!result.success) {
      toast.error(result.message);
      return;
    }
    toast.success("Project updated");
    setEditOpen(false);
    router.refresh();
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      // On success the action redirects to /projects, which rejects this promise
      // with Next's redirect error while the router navigates.
      const result = await deleteProjectAction(project.id);
      setDeleting(false);
      toast.error(result.message);
    } catch (error) {
      if (isRedirectError(error)) {
        toast.success(`Project "${project.name}" deleted`);
        return;
      }
      setDeleting(false);
      toast.error("Could not delete the project. Please try again.");
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        onClick={openEdit}
        className="h-9 gap-2 rounded-lg border-line bg-white text-sm font-semibold text-slate-700"
      >
        <Pencil size={14} aria-hidden="true" /> Edit
      </Button>
      <Button
        variant="outline"
        onClick={() => setDeleteOpen(true)}
        className="h-9 gap-2 rounded-lg border-rose-200 bg-white text-sm font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700"
      >
        <Trash2 size={14} aria-hidden="true" /> Delete
      </Button>

      <Dialog open={editOpen} onOpenChange={(open) => !saving && setEditOpen(open)}>
        <DialogContent className="max-w-xl overflow-hidden border-none p-0 shadow-2xl outline-none">
          <div className="flex h-full flex-col">
            <DialogHeader className="border-b border-line bg-slate-50/60 p-6 pb-4">
              <DialogTitle className="type-wide flex items-center gap-2 text-lg font-bold text-ink">
                <span aria-hidden="true" className="rounded-lg bg-indigo-50 p-1.5 text-indigo-600">
                  <Pencil className="size-4" />
                </span>
                Edit project
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                Update the project details. Team members are managed on the Team page.
              </DialogDescription>
            </DialogHeader>

            <div className="p-6 space-y-4 max-h-[65vh] overflow-y-auto">
              <ProjectFormFields value={form} onChange={setForm} />

              <div className="space-y-1.5">
                <Label htmlFor="project-status" className="text-sm font-semibold">
                  Status
                </Label>
                <select
                  id="project-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as EditableProjectStatus)}
                  className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm font-medium text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                >
                  {PROJECT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <DialogFooter className="border-t border-line bg-slate-50/60 p-6 pt-4">
              <Button variant="ghost" onClick={() => setEditOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button className="h-9 px-5" onClick={handleSave} disabled={saving}>
                {saving && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                Save Changes
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={(open) => !deleting && setDeleteOpen(open)}>
        <DialogContent className="max-w-md border-none shadow-2xl">
          <DialogHeader>
            <DialogTitle className="type-wide flex items-center gap-2 text-lg font-bold text-ink">
              <span aria-hidden="true" className="rounded-lg bg-rose-50 p-1.5 text-rose-600">
                <AlertTriangle className="size-4" />
              </span>
              Delete project?
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-600">
              &ldquo;{project.name}&rdquo; will be permanently deleted. Its team members are
              unassigned (their accounts are kept). This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleteOpen(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button className="h-9 bg-red-600 px-5 text-white hover:bg-red-700" onClick={handleDelete} disabled={deleting}>
              {deleting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              Delete Project
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
