import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, isGoogleAuthEnabled } from "@/auth";
import { LoginForm } from "@/components/auth/LoginForm";

const ERROR_MESSAGES: Record<string, string> = {
  AccessDenied:
    "Google sign-in was refused. An account with this email may already exist: sign in with your username and password instead.",
  Configuration: "Sign-in is misconfigured on the server.",
  CredentialsSignin: "Invalid credentials.",
};

/**
 * Only same-origin targets are allowed after sign-in (no open redirects).
 * Accepts relative paths ("/projects/3") and absolute URLs on this host
 * (next-auth itself produces those); everything else falls back to "/".
 */
function safeCallbackPath(raw: string | undefined, host: string | null): string {
  if (!raw) return "/";
  let path: string | null = null;
  if (raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/\\")) {
    path = raw;
  } else if (host) {
    try {
      const url = new URL(raw);
      if ((url.protocol === "http:" || url.protocol === "https:") && url.host === host) {
        path = `${url.pathname}${url.search}${url.hash}`;
      }
    } catch {
      /* not a URL */
    }
  }
  if (!path || path.startsWith("/login") || path.startsWith("/register")) return "/";
  return path;
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[]; callbackUrl?: string | string[] }>;
}) {
  const params = await searchParams;
  const callbackUrl = safeCallbackPath(
    first(params.callbackUrl),
    (await headers()).get("host"),
  );

  const session = await auth();
  if (session?.user) redirect(callbackUrl);

  const error = first(params.error);
  const initialError = error
    ? ERROR_MESSAGES[error] ?? "Sign-in failed. Please try again."
    : undefined;

  return (
    <LoginForm
      googleEnabled={isGoogleAuthEnabled}
      initialError={initialError}
      callbackUrl={callbackUrl}
    />
  );
}
