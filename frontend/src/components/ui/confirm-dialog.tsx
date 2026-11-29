"use client";

import { useId, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** What will happen, in plain words. */
  description: React.ReactNode;
  /** Names the action, e.g. "Delete task" (never "OK"). */
  confirmLabel: string;
  destructive?: boolean;
  /** When set, the confirm button stays disabled until this word is typed. */
  confirmWord?: string;
  pending?: boolean;
  onConfirm: () => void | Promise<void>;
}

/** In-page replacement for window.confirm(): explains the consequence and names the action. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  destructive = false,
  confirmWord,
  pending = false,
  onConfirm,
}: ConfirmDialogProps) {
  const inputId = useId();
  const [typed, setTyped] = useState("");
  const wordMatches = !confirmWord || typed.trim().toLowerCase() === confirmWord.toLowerCase();

  const handleOpenChange = (next: boolean) => {
    if (pending) return;
    if (!next) setTyped("");
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (wordMatches && !pending) void onConfirm();
          }}
        >
          <DialogHeader>
            <DialogTitle className="type-wide text-lg font-bold text-ink">{title}</DialogTitle>
            <DialogDescription className="text-sm text-slate-600">{description}</DialogDescription>
          </DialogHeader>

          {confirmWord && (
            <div className="grid gap-2">
              <Label htmlFor={inputId} className="text-sm text-slate-700">
                Type <span className="font-bold">{confirmWord}</span> to confirm
              </Label>
              <Input
                id={inputId}
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                autoComplete="off"
                spellCheck={false}
                disabled={pending}
              />
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => handleOpenChange(false)} disabled={pending}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!wordMatches || pending}
              className={
                destructive
                  ? "bg-red-600 hover:bg-red-700 text-white"
                  : undefined
              }
            >
              {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
              {confirmLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
