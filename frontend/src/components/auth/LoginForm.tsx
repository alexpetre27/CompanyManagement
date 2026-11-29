"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, User, Loader2, AlertCircle } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";

/** Messages for the `code` set by the CredentialsSignin subclasses in auth.ts. */
const LOGIN_ERRORS: Record<string, string> = {
  invalid_credentials: "Invalid credentials.",
  rate_limited: "Too many failed login attempts. Try again in a few minutes.",
  backend_unavailable: "Cannot reach the server. Please try again later.",
};

const INPUT_CLASS =
  "w-full h-11 pl-10 pr-4 bg-white border border-input rounded-lg focus:ring-4 focus:ring-indigo-100 focus:border-indigo-600 outline-none transition-colors text-sm font-medium text-ink";

export function LoginForm({
  googleEnabled,
  initialError,
  callbackUrl = "/",
}: {
  googleEnabled: boolean;
  initialError?: string;
  /** Already validated as a same-origin path by the login page. */
  callbackUrl?: string;
}) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(initialError ?? "");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const res = await signIn("credentials", {
        identifier,
        password,
        redirect: false,
      });

      if (res?.error) {
        setError((res.code && LOGIN_ERRORS[res.code]) || LOGIN_ERRORS.invalid_credentials);
        setIsLoading(false);
      } else {
        router.push(callbackUrl);
        router.refresh();
      }
    } catch {
      setError("Something went wrong. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-app px-4">
      <div className="w-full max-w-100">
        <div className="mb-8">
          <BrandMark className="mb-6 size-12" />
          <h1 className="type-display text-[2rem] leading-[1.1] text-ink">Welcome back</h1>
          <p className="mt-2 text-[0.9375rem] text-slate-500">
            Sign in to MicroManager with your username or email.
          </p>
        </div>

        <div className="space-y-6 rounded-panel border border-line bg-white p-7 shadow-[0_28px_56px_-28px_rgb(20_23_46/0.22)] sm:p-8 dark:shadow-none">
          {googleEnabled && (
            <>
              <button
                type="button"
                onClick={() => signIn("google", { callbackUrl })}
                className="flex h-11 w-full items-center justify-center gap-3 rounded-lg border border-input bg-white text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.26.81-.58z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#EA4335"
                  />
                </svg>
                <span>Sign in with Google</span>
              </button>

              <div className="flex items-center gap-3 text-sm text-slate-500" aria-hidden="true">
                <span className="h-px flex-1 bg-line" />
                or
                <span className="h-px flex-1 bg-line" />
              </div>
            </>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm font-semibold text-rose-700">
                <AlertCircle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label htmlFor="login-identifier" className="block text-sm font-semibold text-slate-700">
                Email or username
              </label>
              <div className="relative group">
                <User
                  size={18}
                  aria-hidden="true"
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors"
                />
                <input
                  id="login-identifier"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="login-password" className="block text-sm font-semibold text-slate-700">
                Password
              </label>
              <div className="relative group">
                <Lock
                  size={18}
                  aria-hidden="true"
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors"
                />
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 font-semibold text-paper transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isLoading ? (
                <>
                  <Loader2 size={20} className="animate-spin" aria-hidden="true" />
                  <span className="sr-only">Signing in</span>
                </>
              ) : (
                "Sign in"
              )}
            </button>
          </form>

          <p className="border-t border-line pt-5 text-sm text-slate-500">
            Don&apos;t have an account?{" "}
            <Link href="/register" className="font-semibold text-indigo-600 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
