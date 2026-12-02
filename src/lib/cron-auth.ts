/**
 * Verify that a request to a cron route is from Vercel Cron.
 * Vercel sends an Authorization: Bearer <CRON_SECRET> header.
 *
 * Set CRON_SECRET in Vercel project env vars. Then all /api/cron/* routes
 * verify against it. Routes return 401 if the secret doesn't match.
 */
export function isVercelCron(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    // No CRON_SECRET: allowed in development only. Cron routes are public paths
    // (they skip the login middleware), so in production an unset secret would
    // let anyone trigger LLM spend.
    return process.env.NODE_ENV !== "production";
  }
  const auth = req.headers.get("authorization");
  return auth === `Bearer ${secret}`;
}
