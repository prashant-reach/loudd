/**
 * Who may use the app when Supabase auth is on. Edge-safe (env only, no node APIs),
 * so both middleware and server routes share it.
 *
 *   TEAM_EMAIL_DOMAINS=example.com,studio.example.com   → anyone at these domains
 *   TEAM_EMAILS=alice@gmail.com,bob@example.org         → these exact addresses
 *
 * Either list grants access. If auth is on and BOTH are empty, nobody gets in
 * (secure default) and a warning is logged, rather than silently letting any
 * Google account through.
 */

const csv = (v: string | undefined): string[] =>
  (v ?? "")
    .split(",")
    .map((x) => x.trim().toLowerCase().replace(/^@/, ""))
    .filter(Boolean);

export const allowedDomains = (): string[] => csv(process.env.TEAM_EMAIL_DOMAINS);
export const allowedEmails = (): string[] => csv(process.env.TEAM_EMAILS);

let warned = false;

export function isAllowedEmail(email: string | null | undefined): boolean {
  const e = (email ?? "").trim().toLowerCase();
  if (!e) return false;
  const domains = allowedDomains();
  const emails = allowedEmails();
  if (domains.length === 0 && emails.length === 0) {
    if (!warned) {
      console.warn(
        "[loudd] Supabase auth is on but TEAM_EMAIL_DOMAINS and TEAM_EMAILS are both empty, so every sign-in is rejected. Set one of them.",
      );
      warned = true;
    }
    return false;
  }
  if (emails.includes(e)) return true;
  const domain = e.split("@")[1] ?? "";
  return domains.includes(domain);
}

/** Human-readable description of who can sign in, for the login page. */
export function accessDescription(): string {
  const parts = [
    ...allowedDomains().map((d) => `@${d}`),
    ...(allowedEmails().length ? ["invited addresses"] : []),
  ];
  return parts.length ? parts.join(", ") : "nobody yet (set TEAM_EMAIL_DOMAINS or TEAM_EMAILS)";
}

export const authConfigured = (): boolean =>
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

/**
 * Without Supabase the app has no login at all. That is right for local dev, but
 * a public deployment would hand anyone your LLM bill. In production builds we
 * therefore refuse to serve without auth unless the operator explicitly opts in.
 */
export const unauthenticatedAllowed = (): boolean =>
  process.env.NODE_ENV !== "production" || process.env.ALLOW_UNAUTHENTICATED === "1";
