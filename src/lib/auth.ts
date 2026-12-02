import { isAllowedEmail, unauthenticatedAllowed } from "@/lib/team-access";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

import type { Database } from "@/types/supabase";

/**
 * Supabase Auth helpers. Auth is OPTIONAL — when SUPABASE env vars aren't set,
 * the helpers return a permissive "no-auth-configured" mode so local development
 * can proceed without a Supabase project.
 *
 * For production: set NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY.
 * Then run pnpm db:push to apply schema; sign in via /login.
 */

const isConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);

export function authConfigured() {
  return isConfigured;
}

export async function getSupabaseServer() {
  if (!isConfigured) return null;
  const cookieStore = await cookies();
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options?: CookieOptions }[]) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Server components can't set cookies — safe to ignore (middleware handles it)
          }
        },
      },
    },
  );
}

/**
 * Get the current session. Returns null in unauthenticated/unconfigured state.
 */
export async function getSession() {
  const client = await getSupabaseServer();
  if (!client) return null;
  const { data } = await client.auth.getSession();
  return data.session ?? null;
}

/**
 * Get the current user — verifies the token against Supabase (more secure than getSession()).
 */
export async function getUser() {
  const client = await getSupabaseServer();
  if (!client) return null;
  const { data, error } = await client.auth.getUser();
  if (error) return null;
  return data.user ?? null;
}

export function isTeamMember(email: string | null | undefined): boolean {
  return isAllowedEmail(email);
}

/**
 * Return user if they're an authenticated, allow-listed team member
 * (TEAM_EMAIL_DOMAINS / TEAM_EMAILS). Returns null otherwise — caller should 401.
 * Without Supabase configured, returns a local identity in dev (or when
 * ALLOW_UNAUTHENTICATED=1), and null in production.
 */
export async function requireTeamMember(): Promise<
  { isMock: true; email: string } | { isMock: false; email: string; userId: string } | null
> {
  if (!isConfigured) {
    return unauthenticatedAllowed() ? { isMock: true, email: "local-dev@noauth.local" } : null;
  }
  const user = await getUser();
  if (!user) return null;
  const email = (user.email ?? "").toLowerCase();
  if (!isAllowedEmail(email)) return null;
  return { isMock: false, email, userId: user.id };
}
