"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { User, Mail, Lock, Loader2, AlertCircle, type LucideIcon } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { toast } from "sonner";
import { registerAction } from "@/lib/actions/auth";

type FieldKey = "username" | "email" | "password" | "confirmPassword";

const FIELDS: {
  key: FieldKey;
  label: string;
  type: string;
  placeholder: string;
  autoComplete: string;
  icon: LucideIcon;
}[] = [
  { key: "username", label: "Username", type: "text", placeholder: "Username", autoComplete: "username", icon: User },
  { key: "email", label: "Email", type: "email", placeholder: "name@company.com", autoComplete: "email", icon: Mail },
  { key: "password", label: "Password", type: "password", placeholder: "••••••••", autoComplete: "new-password", icon: Lock },
  {
    key: "confirmPassword",
    label: "Confirm password",
    type: "password",
    placeholder: "••••••••",
    autoComplete: "new-password",
    icon: Lock,
  },
];

/** Public self-registration. (Signed-in admins add people from the Team page instead.) */
export function RegisterForm() {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const [formData, setFormData] = useState<Record<FieldKey, string>>({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setError("");

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match!");
      return;
    }

    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setIsLoading(true);
    const result = await registerAction({
      username: formData.username.trim(),
      email: formData.email.trim(),
      password: formData.password,
    });
    setIsLoading(false);

    if (!result.success) {
      setError(result.message);
      return;
    }
    toast.success("Account created. You can sign in now.");
    router.push("/login");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-app px-4 py-12">
      <div className="w-full max-w-100">
        <div className="mb-8">
          <BrandMark className="mb-6 size-12" />
          <h1 className="type-display text-[2rem] leading-[1.1] text-ink">Create an account</h1>
          <p className="mt-2 text-[0.9375rem] text-slate-500">You&apos;ll sign in with your username or email.</p>
        </div>

        <div className="rounded-panel border border-line bg-white p-7 shadow-[0_28px_56px_-28px_rgb(20_23_46/0.22)] sm:p-8 dark:shadow-none">
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm font-semibold text-rose-700">
                <AlertCircle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                {error}
              </div>
            )}

            {FIELDS.map((field) => (
              <div key={field.key} className="space-y-2">
                <label htmlFor={`register-${field.key}`} className="block text-sm font-semibold text-slate-700">
                  {field.label}
                </label>
                <div className="relative group">
                  <field.icon
                    aria-hidden="true"
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors"
                    size={18}
                  />
                  <input
                    id={`register-${field.key}`}
                    type={field.type}
                    required
                    autoComplete={field.autoComplete}
                    className="h-11 w-full rounded-lg border border-input bg-white pl-10 pr-4 text-sm font-medium text-ink outline-none transition-colors placeholder:text-slate-400 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100"
                    placeholder={field.placeholder}
                    value={formData[field.key]}
                    onChange={(e) => setFormData({ ...formData, [field.key]: e.target.value })}
                  />
                </div>
                {field.key === "password" && (
                  <p className="text-xs text-slate-500">At least 6 characters.</p>
                )}
              </div>
            ))}

            <button
              type="submit"
              disabled={isLoading}
              className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 font-semibold text-paper transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isLoading ? (
                <>
                  <Loader2 className="animate-spin" size={20} aria-hidden="true" />
                  <span className="sr-only">Creating account</span>
                </>
              ) : (
                "Register now"
              )}
            </button>
          </form>

          <div className="mt-6 border-t border-line pt-5">
            <p className="text-sm text-slate-500">
              Already have an account?{" "}
              <Link href="/login" className="font-semibold text-indigo-600 hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
