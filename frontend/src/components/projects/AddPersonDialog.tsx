"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";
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
import { registerAction } from "@/lib/actions/auth";

const EMPTY = { username: "", email: "", password: "" };

/** Lets an admin create an account without leaving the app. The new person starts without a project. */
export function AddPersonDialog({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const router = useRouter();
  const id = useId();
  const [open, setOpen] = useState(defaultOpen);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const close = (next: boolean) => {
    if (saving) return;
    setOpen(next);
    if (!next) {
      setForm(EMPTY);
      setError("");
      // Drop "?add=1" so a refresh doesn't open the dialog again.
      if (defaultOpen) router.replace("/users");
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.password.length < 6) {
      setError("The password must be at least 6 characters.");
      return;
    }
    setSaving(true);
    const result = await registerAction({
      username: form.username.trim(),
      email: form.email.trim(),
      password: form.password,
    });
    setSaving(false);
    if (!result.success) {
      setError(result.message);
      return;
    }
    toast.success(`Added ${form.username.trim()}`);
    close(false);
    router.refresh();
  };

  const field = (key: keyof typeof EMPTY) => ({
    id: `${id}-${key}`,
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value }),
    disabled: saving,
    required: true,
  });

  return (
    <>
      <Button onClick={() => setOpen(true)} className="h-10 rounded-lg px-4">
        <UserPlus size={16} aria-hidden="true" /> Add person
      </Button>
      <Dialog open={open} onOpenChange={close}>
        <DialogContent className="max-w-md">
          <form onSubmit={submit} className="grid gap-4" noValidate>
            <DialogHeader>
              <DialogTitle className="type-wide text-lg font-bold text-ink">Add a person</DialogTitle>
              <DialogDescription className="text-sm text-slate-600">
                They can sign in with this username or email straight away. Give them the password yourself;
                they can change it in Settings.
              </DialogDescription>
            </DialogHeader>

            {error && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700">
                {error}
              </p>
            )}

            <div className="grid gap-2">
              <Label htmlFor={`${id}-username`}>Username</Label>
              <Input {...field("username")} autoComplete="off" minLength={3} maxLength={50} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor={`${id}-email`}>Email</Label>
              <Input {...field("email")} type="email" autoComplete="off" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor={`${id}-password`}>Temporary password</Label>
              <Input {...field("password")} type="password" autoComplete="new-password" minLength={6} />
              <p className="text-xs text-slate-500">At least 6 characters.</p>
            </div>

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => close(false)} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="animate-spin" aria-hidden="true" />}
                Add person
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
