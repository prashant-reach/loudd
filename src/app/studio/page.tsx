"use client";

import type { OptionsResponse } from "@/lib/options-types";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

type Options = OptionsResponse;

const MODE_DESC: Record<string, string> = {
  punch: "Punch (15–22s, 35–65 words)",
  narrative: "Narrative (30–42s, 75–130 words)",
};

function StudioInner() {
  const params = useSearchParams();
  const presetTopic = params.get("topic") ?? "";
  const presetHost = params.get("host");
  // Strip .md suffix from URL params — older Researcher runs saved IP/format slugs WITH .md extension
  const stripMd = (v: string | null): string | null => (v ? v.replace(/\.md$/, "") : v);
  const presetIp = stripMd(params.get("ip"));
  const presetFormat = stripMd(params.get("format"));
  const presetMode = params.get("mode");
  const sourceTopicId = params.get("id");
  const seriesPart = params.get("seriesPart") || undefined;
  const presetNotes = params.get("notes") ?? "";

  const [options, setOptions] = useState<Options | null>(null);
  const [topic, setTopic] = useState(presetTopic);
  const [host, setHost] = useState<string>(presetHost ?? "");
  const [ipSlug, setIpSlug] = useState<string>(presetIp ?? "");
  const [formatSlug, setFormatSlug] = useState<string>(presetFormat ?? "");
  const [mode, setMode] = useState<string>(presetMode ?? "narrative");
  const [notes, setNotes] = useState(presetNotes);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultId, setResultId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/options")
      .then((r) => r.json())
      .then((opts: Options) => {
        setOptions(opts);
        // Validate preset values against loaded options. If a preset doesn't match an
        // option (e.g. Researcher returned a bad slug), fall back to first option.
        setHost((h) => (opts.hosts.some((x) => x.slug === h) ? h : (opts.hosts[0]?.slug ?? "")));
        setIpSlug((i) => (opts.ips.includes(i) ? i : opts.ips[0]));
        setFormatSlug((f) => (opts.formats.includes(f) ? f : opts.formats[0]));
        setMode((m) => (opts.modes.includes(m) ? m : "narrative"));
      })
      .catch(() => setError("Failed to load options."));
  }, []);

  async function handleGenerate() {
    setLoading(true);
    setError(null);
    setResultId(null);
    try {
      const resp = await fetch("/api/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ topic, host, ipSlug, formatSlug, mode, notes: notes || undefined, seriesPart }),
      });
      if (!resp.ok) {
        const data = (await resp.json().catch(() => ({}))) as { error?: string; message?: string };
        throw new Error(data.message ?? data.error ?? `HTTP ${resp.status}`);
      }
      const data = (await resp.json()) as { id: string };
      setResultId(data.id);

      // If we came from an approved topic, mark it completed
      if (sourceTopicId) {
        fetch(`/api/topics/${sourceTopicId}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ status: "completed" }),
        }).catch(() => {});
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  if (!options) {
    return <div className="text-ink-soft">Loading options…</div>;
  }

  const ready = topic.trim().length > 8 && host && ipSlug && formatSlug && mode;

  return (
    <div className="max-w-2xl mx-auto">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight mb-1">Script Studio</h1>
        <p className="text-ink-soft text-sm">
          Generate a content bundle. Pipeline: Scriptwriter → Linter → Critics → Editor brief + Caption.
          Takes ~30–60 seconds.
        </p>
        {sourceTopicId && (
          <p className="text-xs text-emerald-700 mt-2">
            ↳ Pre-filled from approved topic <code className="font-mono">{sourceTopicId.slice(0, 12)}</code>
          </p>
        )}
      </header>

      <div className="space-y-5 border border-ink-mute/20 rounded-lg p-6 bg-paper">
        <Field label="Topic / question (what's the viewer worried about?)">
          <textarea
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. Should I worry that my SIP returns have been flat for 18 months?"
            rows={2}
            className="w-full border border-ink-mute/30 rounded p-3 text-sm bg-paper-warm focus:outline-none focus:border-ink"
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Host">
            <select
              value={host}
              onChange={(e) => setHost(e.target.value)}
              className="w-full border border-ink-mute/30 rounded p-2 text-sm bg-paper-warm"
            >
              {options.hosts.map((h) => (
                <option key={h.slug} value={h.slug}>
                  {h.name}
                  {h.tagline ? ` (${h.tagline})` : ""}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Mode">
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              className="w-full border border-ink-mute/30 rounded p-2 text-sm bg-paper-warm"
            >
              {options.modes.map((m) => (
                <option key={m} value={m}>{MODE_DESC[m] ?? m}</option>
              ))}
            </select>
          </Field>

          <Field label="IP / Series">
            <select
              value={ipSlug}
              onChange={(e) => setIpSlug(e.target.value)}
              className="w-full border border-ink-mute/30 rounded p-2 text-sm bg-paper-warm font-mono text-xs"
            >
              {options.ips.map((i) => (
                <option key={i} value={i}>{i}</option>
              ))}
            </select>
          </Field>

          <Field label="Format">
            <select
              value={formatSlug}
              onChange={(e) => setFormatSlug(e.target.value)}
              className="w-full border border-ink-mute/30 rounded p-2 text-sm bg-paper-warm font-mono text-xs"
            >
              {options.formats.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Notes for the scriptwriter (optional)">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Any specific angle, lived anchor, or constraint the host wants surfaced"
            rows={2}
            className="w-full border border-ink-mute/30 rounded p-3 text-sm bg-paper-warm focus:outline-none focus:border-ink"
          />
        </Field>

        <button
          onClick={handleGenerate}
          disabled={!ready || loading}
          className="w-full bg-ink text-paper font-medium rounded py-3 disabled:bg-ink-mute/40 hover:bg-ink-soft transition"
        >
          {loading ? "Generating… (this takes 30–60s)" : "Generate bundle"}
        </button>
      </div>

      {error && (
        <div className="mt-6 border border-red-300 bg-red-50 text-red-800 rounded p-4 text-sm">
          <p className="font-medium mb-1">Generation failed</p>
          <p className="font-mono text-xs">{error}</p>
        </div>
      )}

      {resultId && (
        <div className="mt-6 border border-emerald-300 bg-emerald-50 rounded p-5">
          <p className="text-emerald-800 font-medium mb-2">✓ Bundle generated</p>
          <p className="text-sm text-emerald-900/80 mb-3">ID: <code className="font-mono">{resultId}</code></p>
          <Link
            href={`/brief/${resultId}`}
            className="inline-block bg-ink text-paper text-sm font-medium px-4 py-2 rounded hover:bg-ink-soft"
          >
            Open brief →
          </Link>
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-medium uppercase tracking-wider text-ink-mute block mb-1.5">
        {label}
      </span>
      {children}
    </label>
  );
}

export default function StudioPage() {
  return (
    <Suspense fallback={<div className="text-ink-soft">Loading…</div>}>
      <StudioInner />
    </Suspense>
  );
}
