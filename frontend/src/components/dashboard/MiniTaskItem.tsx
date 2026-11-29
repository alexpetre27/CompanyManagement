"use client";

import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import type { DifficultyLevel, Task } from "@/types/dashboard";
import { cn } from "@/lib/utils";

interface TaskItemMiniProps extends Task {
  onToggle?: () => void;
  pending?: boolean;
}

const EFFORT: Record<DifficultyLevel, { label: string; dot: string }> = {
  LOW: { label: "Low effort", dot: "bg-emerald-500" },
  MEDIUM: { label: "Medium effort", dot: "bg-amber-500" },
  HIGH: { label: "High effort", dot: "bg-rose-500" },
};

/** A task as one toggle button: the title comes first so it starts the button's accessible name. */
export function TaskItemMini({
  title,
  projectName,
  isCompleted,
  difficulty,
  onToggle,
  pending,
}: TaskItemMiniProps) {
  const effort = difficulty ? EFFORT[difficulty] : null;

  // The check mark pops when the task is ticked here, not for tasks already done when the
  // list first appears. (Adjusting state while rendering is React's pattern for reacting to a
  // prop change without an effect.)
  const [shownCompleted, setShownCompleted] = useState(isCompleted);
  const [justTicked, setJustTicked] = useState(false);
  if (shownCompleted !== isCompleted) {
    setShownCompleted(isCompleted);
    setJustTicked(isCompleted);
  }

  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={pending}
      aria-pressed={isCompleted}
      title={isCompleted ? "Mark as not done" : "Mark as done"}
      className="group flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors disabled:opacity-60"
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
          isCompleted
            ? "border-emerald-600 bg-emerald-600 text-paper"
            : "border-slate-300 text-transparent group-hover:border-indigo-500",
        )}
      >
        {pending ? (
          <Loader2 size={11} className="animate-spin text-slate-400" />
        ) : (
          // Keyed on the state, so ticking a task remounts the mark and it pops in.
          <Check
            key={isCompleted ? "done" : "open"}
            size={11}
            strokeWidth={3}
            className={justTicked ? "animate-in zoom-in-50 spin-in-[-30deg] duration-300" : undefined}
          />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span
          className={cn(
            "block truncate text-sm font-semibold",
            isCompleted ? "text-slate-400 line-through" : "text-ink",
          )}
        >
          {title}
        </span>
        <span className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
          <span className="truncate">{projectName}</span>
          {effort && !isCompleted && (
            <span className="flex shrink-0 items-center gap-1">
              <span aria-hidden="true" className={cn("size-1.5 rounded-full", effort.dot)} />
              {effort.label}
            </span>
          )}
        </span>
      </span>
    </button>
  );
}
