"use client";

import { useId } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Github, Globe } from "lucide-react";
import type { Project } from "@/types/project";

/** Editable project fields shared by the Create and Edit dialogs (form-friendly strings). */
export interface ProjectFormState {
  name: string;
  version: string;
  port: string;
  description: string;
  repoUrl: string;
  liveUrl: string;
  /** Comma separated. */
  techStack: string;
}

export const EMPTY_PROJECT_FORM: ProjectFormState = {
  name: "",
  version: "v1.0.0",
  port: "3000",
  description: "",
  repoUrl: "",
  liveUrl: "",
  techStack: "",
};

export function projectToForm(project: Project): ProjectFormState {
  return {
    name: project.name ?? "",
    version: project.version ?? "",
    port: project.port != null ? String(project.port) : "",
    description: project.description ?? "",
    repoUrl: project.repoUrl ?? "",
    liveUrl: project.liveUrl ?? "",
    techStack: (project.techStack ?? []).join(", "),
  };
}

/** Client-side checks; returns an error message or null. The backend validates the rest. */
export function validateProjectForm(
  form: ProjectFormState,
  { portOptional = false }: { portOptional?: boolean } = {},
): string | null {
  if (!form.name.trim()) return "Project name is required.";
  if (portOptional && form.port.trim() === "") return null;
  const port = Number(form.port);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return "Port must be between 1 and 65535.";
  }
  return null;
}

/** Converts the form into the fields shared by the create and update payloads. */
export function formToPayload(form: ProjectFormState) {
  return {
    name: form.name.trim(),
    version: form.version.trim(),
    port: Number(form.port),
    description: form.description,
    repoUrl: form.repoUrl.trim(),
    liveUrl: form.liveUrl.trim(),
    techStack: form.techStack
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  };
}

export function ProjectFormFields({
  value,
  onChange,
}: {
  value: ProjectFormState;
  onChange: (next: ProjectFormState) => void;
}) {
  // Unique per form instance, so labels always point at this form's inputs.
  const id = useId();
  const fieldId = (key: keyof ProjectFormState) => `${id}-${key}`;
  const set = (key: keyof ProjectFormState) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChange({ ...value, [key]: e.target.value });

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label htmlFor={fieldId("name")} className="text-sm font-semibold">
            Project name
          </Label>
          <Input
            id={fieldId("name")}
            className="h-9 text-sm"
            value={value.name}
            onChange={set("name")}
            placeholder="Auth Service"
            required
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={fieldId("version")} className="text-sm font-semibold">
            Version
          </Label>
          <Input id={fieldId("version")} className="h-9 text-sm" value={value.version} onChange={set("version")} />
        </div>
      </div>

      <div className="space-y-1">
        <Label htmlFor={fieldId("description")} className="text-sm font-semibold">
          Description
        </Label>
        <Textarea
          id={fieldId("description")}
          className="min-h-17.5 text-sm resize-none"
          value={value.description}
          onChange={set("description")}
          placeholder="Service purpose..."
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label htmlFor={fieldId("port")} className="text-sm font-semibold">
            Port
          </Label>
          <Input
            id={fieldId("port")}
            type="number"
            min={1}
            max={65535}
            className="h-9 text-sm"
            value={value.port}
            onChange={set("port")}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={fieldId("techStack")} className="text-sm font-semibold">
            Tech stack (comma separated)
          </Label>
          <Input
            id={fieldId("techStack")}
            className="h-9 text-sm"
            value={value.techStack}
            onChange={set("techStack")}
            placeholder="Java, Docker, Redis"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label htmlFor={fieldId("repoUrl")} className="flex items-center gap-1 text-sm font-semibold">
            <Github size={12} aria-hidden="true" /> Repo URL
          </Label>
          <Input
            id={fieldId("repoUrl")}
            type="url"
            className="h-9 text-sm"
            value={value.repoUrl}
            onChange={set("repoUrl")}
            placeholder="https://github.com/..."
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={fieldId("liveUrl")} className="flex items-center gap-1 text-sm font-semibold">
            <Globe size={12} aria-hidden="true" /> Live URL
          </Label>
          <Input
            id={fieldId("liveUrl")}
            type="url"
            className="h-9 text-sm"
            value={value.liveUrl}
            onChange={set("liveUrl")}
            placeholder="https://..."
          />
        </div>
      </div>
    </>
  );
}
