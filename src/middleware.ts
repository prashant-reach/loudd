import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { authConfigured, isAllowedEmail, unauthenticatedAllowed } from "@/lib/team-access";

/**
 * Middleware: enforce auth on team-only routes.
 *
 * - All web pages (except /login, /brief/[id], /auth/*) require an authenticated
 *   user allowed by TEAM_EMAIL_DOMAINS / TEAM_EMAILS (see src/lib/team-access.ts).
 * - /brief/[id] stays public (editor handoff page).
 * - /api/cron/* uses CRON_SECRET (handled per-route).
 * - /api/brief/[id]/* stays public so the editor can mark-ready / attach video.
 * - All other /api/* routes are auth-gated by middleware (write a token check
 *   into individual routes if you want to allow non-cookie access).
 *
 * Without Supabase env vars set, middleware is a no-op in development. In a
 * production build it refuses to serve protected routes unless
 * ALLOW_UNAUTHENTICATED=1 is set, so a public deploy never runs open by accident.
 */

const isConfigured = authConfigured();

const PUBLIC_PREFIXES = [
  "/brief/",
  "/login",
  "/auth/",
  "/api/brief/",
  "/api/cron/",
  "/api/health",
  "/api/options",
  "/_next/",
  "/favicon.ico",
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (PUBLIC_PREFIXES.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  if (!isConfigured) {
    if (unauthenticatedAllowed()) return NextResponse.next();
    return new NextResponse(
      "Loudd is running in production without auth. Configure Supabase auth (see docs/deployment.md) or set ALLOW_UNAUTHENTICATED=1 if this instance is private.",
      { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } },
    );
  }

  if (request.method === "OPTIONS") return NextResponse.next();

  const response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options?: CookieOptions }[]) {
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Team allowlist (TEAM_EMAIL_DOMAINS / TEAM_EMAILS)
  if (!isAllowedEmail(user.email)) {
    await supabase.auth.signOut().catch(() => {});
    return NextResponse.redirect(new URL("/login?error=not_team", request.url));
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
