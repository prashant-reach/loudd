"use client";

import { createBrowserClient } from "@supabase/ssr";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

function LoginInner() {
  const params = useSearchParams();
  const error = params.get("error");
  const next = params.get("next") ?? "/";

  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );

  async function signInWithGoogle() {
    if (!configured) {
      setMessage("Supabase not configured.");
      return;
    }
    setSubmitting(true);
    setMessage(null);
    try {
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      );
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
          queryParams: {
            // Optional: hint Google to show only accounts from one Workspace domain.
            // Real enforcement is server-side (TEAM_EMAIL_DOMAINS / TEAM_EMAILS).
            ...(process.env.NEXT_PUBLIC_GOOGLE_HD ? { hd: process.env.NEXT_PUBLIC_GOOGLE_HD } : {}),
            access_type: "offline",
            prompt: "consent",
          },
        },
      });
      if (error) throw error;
      // signInWithOAuth redirects the browser — no further work
    } catch (e) {
      setSubmitting(false);
      setMessage(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div className="max-w-sm mx-auto mt-24">
      <div className="mb-10 text-center">
        <h1 className="text-3xl font-semibold tracking-tight">Loudd</h1>
        <p className="text-ink-soft text-sm mt-2">Content studio · team sign-in</p>
      </div>

      {error === "not_team" && (
        <div className="mb-4 border border-red-300 bg-red-50 text-red-800 rounded p-3 text-sm">
          That account isn&apos;t on this workspace&apos;s team list. Ask an admin to add your email or domain.
        </div>
      )}
      {error === "missing_code" && (
        <div className="mb-4 border border-red-300 bg-red-50 text-red-800 rounded p-3 text-sm">
          Sign-in flow returned without a code. Try again.
        </div>
      )}
      {!configured && (
        <div className="mb-4 border border-amber-300 bg-amber-50 text-amber-900 rounded p-3 text-xs">
          Supabase env vars not set. Auth is off; see docs/deployment.md to enable it.
        </div>
      )}

      <button
        onClick={signInWithGoogle}
        disabled={submitting || !configured}
        className="w-full border border-ink-mute/30 rounded py-3 px-4 text-sm font-medium bg-white hover:bg-paper-warm disabled:opacity-50 flex items-center justify-center gap-3"
      >
        <svg className="w-5 h-5" viewBox="0 0 48 48">
          <path fill="#FFC107" d="M43.6 20.5h-1.9v-.1H24v8h11.3c-1.6 4.7-6 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.5 29.3 4.5 24 4.5c-11 0-20 9-20 20s9 20 20 20c10.4 0 19.4-7.6 19.4-20 0-1.4-.1-2.7-.3-4z"/>
          <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.5 29.3 4.5 24 4.5c-7.7 0-14.4 4.4-17.7 10.2z"/>
          <path fill="#4CAF50" d="M24 44.5c5.2 0 10-2 13.6-5.2l-6.3-5.3c-2 1.4-4.6 2.3-7.3 2.3-5.3 0-9.7-3.3-11.3-8l-6.6 5.1C9.6 40 16.3 44.5 24 44.5z"/>
          <path fill="#1976D2" d="M43.6 20.5h-1.9v-.1H24v8h11.3c-.8 2.3-2.3 4.2-4.3 5.5l6.3 5.3c-.4.3 6.7-4.9 6.7-14.7 0-1.4-.1-2.7-.4-4z"/>
        </svg>
        <span>{submitting ? "Redirecting…" : "Sign in with Google"}</span>
      </button>

      <p className="text-xs text-ink-mute mt-4 text-center">
        Only team members on this workspace&apos;s allowlist can sign in.
      </p>

      {message && <p className="mt-4 text-sm text-red-800 font-mono">{message}</p>}
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginInner />
    </Suspense>
  );
}
