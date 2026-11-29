import NextAuth, { CredentialsSignin, type DefaultSession } from "next-auth";
import type { Provider } from "next-auth/providers";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
// Makes the "next-auth/jwt" module resolvable for the augmentation below.
export type { JWT } from "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    accessToken?: string;
    user: {
      username?: string;
      role?: string;
      avatar?: string | null;
    } & DefaultSession["user"];
  }
  interface User {
    username?: string;
    token?: string;
    role?: string;
    avatar?: string | null;
    expiresInMs?: number;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    accessToken?: string;
    accessTokenExpires?: number;
    username?: string;
    role?: string;
    avatar?: string | null;
  }
}

const API_URL = process.env.INTERNAL_API_URL || "http://localhost:8080/api";
const DEFAULT_TOKEN_LIFETIME_MS = 24 * 60 * 60 * 1000;

interface BackendLoginResponse {
  token: string;
  expiresInMs?: number;
  username: string;
  email: string;
  role: string;
  avatar: string | null;
}

/**
 * Credential sign-in failures. The `code` is put in the `code` query parameter that
 * signIn() returns to the client, so LoginForm can show a precise message.
 */
class InvalidCredentialsError extends CredentialsSignin {
  code = "invalid_credentials";
}
class RateLimitedError extends CredentialsSignin {
  code = "rate_limited";
}
class BackendUnavailableError extends CredentialsSignin {
  code = "backend_unavailable";
}

/**
 * The browser's IP address. Next.js fills X-Forwarded-For from the socket when no proxy set it; behind a
 * reverse proxy, the last entry is the one that proxy appended. A client can forge earlier entries, which
 * is why the backend also caps failures per account across all addresses.
 */
function clientAddress(request: Request | undefined): string | null {
  const forwarded = request?.headers?.get("x-forwarded-for");
  const last = forwarded?.split(",").map((part) => part.trim()).filter(Boolean).at(-1);
  const candidate = (last || request?.headers?.get("x-real-ip") || "").replace(/^::ffff:/, "");
  return /^[0-9A-Fa-f:.]{2,45}$/.test(candidate) ? candidate : null;
}

export const isGoogleAuthEnabled = Boolean(
  process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET,
);

const providers: Provider[] = [
  Credentials({
    name: "Credentials",
    credentials: {
      identifier: { label: "Username/Email", type: "text" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials, request) {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      // Lets the backend rate-limit failed logins per browser instead of per account only, so a
      // stranger guessing a username can't lock its owner out. Only sent with the shared secret.
      const secret = process.env.INTERNAL_API_SECRET;
      const clientIp = clientAddress(request);
      if (secret && clientIp) {
        headers["X-Internal-Secret"] = secret;
        headers["X-Client-IP"] = clientIp;
      }

      let res: Response;
      try {
        res = await fetch(`${API_URL}/auth/login`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            identifier: credentials?.identifier,
            password: credentials?.password,
          }),
          cache: "no-store",
        });
      } catch (error) {
        console.error("Login request to backend failed", error);
        throw new BackendUnavailableError();
      }

      if (res.status === 429) throw new RateLimitedError();
      if (res.status >= 500) throw new BackendUnavailableError();
      if (!res.ok) throw new InvalidCredentialsError();

      const data: BackendLoginResponse | null = await res.json().catch(() => null);
      if (!data?.token) throw new BackendUnavailableError();
      return {
        id: data.username,
        name: data.username,
        username: data.username,
        email: data.email,
        token: data.token,
        expiresInMs: data.expiresInMs,
        role: data.role,
        avatar: data.avatar,
      };
    },
  }),
];

if (isGoogleAuthEnabled) {
  providers.push(
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    }),
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,

  session: {
    strategy: "jwt",
    // Never outlive the backend token (24h by default, see JWT_EXPIRATION_MS).
    maxAge: DEFAULT_TOKEN_LIFETIME_MS / 1000,
  },

  callbacks: {
    /**
     * For Google sign-ins, exchange the verified Google identity for a backend token.
     * The backend only accepts this call with the shared INTERNAL_API_SECRET.
     */
    async signIn({ user, account, profile }) {
      if (account?.provider !== "google") return true;

      if (!profile?.email || profile.email_verified !== true) return false;
      const secret = process.env.INTERNAL_API_SECRET;
      if (!secret) {
        console.error("INTERNAL_API_SECRET is not set; Google sign-in is disabled.");
        return false;
      }

      try {
        const res = await fetch(`${API_URL}/auth/social`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Internal-Secret": secret,
          },
          body: JSON.stringify({
            email: profile.email,
            username: profile.name || profile.email.split("@")[0],
            avatar: profile.picture,
          }),
          cache: "no-store",
        });
        if (!res.ok) return false;

        const data: BackendLoginResponse = await res.json();
        Object.assign(user, {
          name: data.username,
          username: data.username,
          email: data.email,
          token: data.token,
          expiresInMs: data.expiresInMs,
          role: data.role,
          avatar: data.avatar,
        });
        return true;
      } catch (error) {
        console.error("Social login request to backend failed", error);
        return false;
      }
    },

    async jwt({ token, user }) {
      if (user) {
        token.accessToken = user.token;
        token.accessTokenExpires =
          Date.now() + (user.expiresInMs ?? DEFAULT_TOKEN_LIFETIME_MS);
        token.username = user.username;
        token.role = user.role;
        token.avatar = user.avatar;
      }

      // Backend token expired: drop the session so the user is sent back to /login
      // instead of seeing empty pages.
      if (
        !token.accessToken ||
        (token.accessTokenExpires && Date.now() >= token.accessTokenExpires)
      ) {
        return null;
      }
      return token;
    },

    async session({ session, token }) {
      session.accessToken = token.accessToken;
      if (session.user) {
        session.user.username = token.username || session.user.name || "";
        session.user.role = token.role || "USER";
        session.user.avatar = token.avatar || null;
      }
      return session;
    },
  },

  pages: {
    signIn: "/login",
    error: "/login",
  },

  secret: process.env.AUTH_SECRET,
});
