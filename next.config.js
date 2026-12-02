/** @type {import('next').NextConfig} */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseHost = SUPABASE_URL.replace(/^https?:\/\//, "").replace(/\/$/, "");
const supabaseWildcard = supabaseHost ? `https://${supabaseHost} wss://${supabaseHost}` : "";

// Production CSP — allows our own origin + Supabase for auth/realtime + Google OAuth for sign-in.
const csp = [
  `default-src 'self'`,
  // Next.js inlines bootstrap JS — needs 'unsafe-inline' for the script bootstrap. 'unsafe-eval' for
  // dev-only React. In a stricter prod-only build we'd use script nonces, but Next.js doesn't make
  // that easy without additional config. This is acceptable for a team-only auth-gated app.
  `script-src 'self' 'unsafe-inline' 'unsafe-eval' https://accounts.google.com`,
  `style-src 'self' 'unsafe-inline'`,
  `img-src 'self' data: blob: https:`,
  `font-src 'self' data:`,
  `connect-src 'self' ${supabaseWildcard} https://accounts.google.com https://api.anthropic.com https://www.googleapis.com https://graph.facebook.com`,
  `frame-src 'self' https://accounts.google.com`,
  `frame-ancestors 'none'`,
  `base-uri 'self'`,
  `form-action 'self' https://accounts.google.com`,
  `object-src 'none'`,
  `upgrade-insecure-requests`,
]
  .filter(Boolean)
  .join("; ");

const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "X-XSS-Protection", value: "1; mode=block" },
  { key: "Content-Security-Policy", value: csp },
];

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    serverActions: { bodySizeLimit: "5mb" },
  },
  // Include the bible/ markdown files in every serverless function bundle.
  // Without this, Vercel's output tracer won't see them (they're not imported as
  // modules — read via fs at runtime).
  // Every page reads bible/channel.md + hosts, so include the bible everywhere.
  outputFileTracingIncludes: {
    "/**/*": ["./bible/**/*"],
  },
  // `NEXT_OUTPUT=standalone pnpm build` produces a minimal server for Docker.
  ...(process.env.NEXT_OUTPUT === "standalone" ? { output: "standalone" } : {}),
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

module.exports = nextConfig;
