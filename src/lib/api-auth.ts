import { NextResponse } from "next/server";

import { rateLimit, rateLimitKey } from "./rate-limit";
import { requireTeamMember } from "./auth";

export interface ApiGuardOpts {
  rateLimit?: {
    limit: number;
    windowSeconds: number;
    /** Identifier in the rate-limit key. e.g. "generate" or "research". */
    keyPart: string;
  };
  /** Skip auth (use only for cron/public endpoints). */
  allowAnonymous?: boolean;
}

export interface GuardResult {
  /** If null, the guard already returned a response (401/429). Don't proceed. */
  proceed: boolean;
  response?: NextResponse;
  email?: string;
}

/**
 * Standard guard for protected API routes. Returns null on failure (with a response).
 * Calls:
 *   const g = await apiGuard(req, { rateLimit: { limit: 10, windowSeconds: 60, keyPart: "generate" } });
 *   if (!g.proceed) return g.response!;
 */
export async function apiGuard(req: Request, opts: ApiGuardOpts = {}): Promise<GuardResult> {
  let email: string | undefined;

  if (!opts.allowAnonymous) {
    const member = await requireTeamMember();
    if (!member) {
      return {
        proceed: false,
        response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
      };
    }
    if (!member.isMock) email = member.email;
  }

  // Same-origin check on mutation methods (CSRF mitigation)
  const method = req.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD" && method !== "OPTIONS") {
    const origin = req.headers.get("origin");
    const referer = req.headers.get("referer");
    const host = req.headers.get("host");
    const expectedOrigin = host ? `${getProto(req)}://${host}` : null;

    if (expectedOrigin) {
      const matchesOrigin = origin && origin === expectedOrigin;
      const matchesReferer = referer && referer.startsWith(expectedOrigin);
      if (!matchesOrigin && !matchesReferer) {
        return {
          proceed: false,
          response: NextResponse.json({ error: "Cross-origin request rejected" }, { status: 403 }),
        };
      }
    }
  }

  if (opts.rateLimit) {
    const key = rateLimitKey(req, opts.rateLimit.keyPart, email);
    const result = await rateLimit({
      key,
      limit: opts.rateLimit.limit,
      windowSeconds: opts.rateLimit.windowSeconds,
    });
    if (!result.ok) {
      return {
        proceed: false,
        response: NextResponse.json(
          {
            error: "Rate limit exceeded",
            message: `Hit ${result.hits}/${result.limit} in window. Retry in ${result.retryAfterSeconds}s.`,
          },
          {
            status: 429,
            headers: {
              "Retry-After": String(result.retryAfterSeconds ?? 60),
              "X-RateLimit-Limit": String(result.limit),
              "X-RateLimit-Remaining": String(Math.max(0, result.limit - result.hits)),
            },
          },
        ),
      };
    }
  }

  return { proceed: true, email };
}

function getProto(req: Request): string {
  const xfp = req.headers.get("x-forwarded-proto");
  if (xfp) return xfp.split(",")[0].trim();
  const url = new URL(req.url);
  return url.protocol.replace(":", "");
}
