"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";
import { themeConfig, DifficultyLevel, DifficultySelectorProps } from "@/types/dashboard";

const LABELS: Record<DifficultyLevel, string> = { LOW: "Low", MEDIUM: "Medium", HIGH: "High" };

/** A native radio group, styled as three tiles: arrow keys move the choice, Tab leaves the group. */
export function DifficultySelector({ value, onChange }: DifficultySelectorProps) {
  const name = useId();

  return (
    <fieldset>
      <legend className="text-sm font-bold text-slate-700 pl-1 mb-2">Effort</legend>
      <div className="grid grid-cols-3 gap-3">
        {(Object.keys(themeConfig) as DifficultyLevel[]).map((level) => {
          const isSelected = value === level;
          const theme = themeConfig[level];
          return (
            <label
              key={level}
              className={cn(
                "cursor-pointer relative flex flex-col items-center justify-center p-3 h-24 rounded-2xl border-2 transition-colors",
                "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-indigo-600",
                isSelected ? cn("bg-white shadow-md", theme.border) : "bg-white/50 border-transparent hover:bg-white hover:border-slate-200",
              )}
            >
              <input
                type="radio"
                name={name}
                value={level}
                checked={isSelected}
                onChange={() => onChange(level)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={cn("mb-2 p-1.5 rounded-full transition-colors", isSelected ? theme.bg : "bg-slate-100")}
              >
                <theme.icon size={18} className={isSelected ? theme.accent : "text-slate-500"} />
              </span>
              <span className={cn("text-sm font-bold transition-colors", isSelected ? theme.accent : "text-slate-600")}>
                {LABELS[level]}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
