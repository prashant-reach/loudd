"use client";

import type { OptionsResponse } from "@/lib/options-types";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import type { ContentType, StoredTopic, TopicSource } from "@/lib/topics";

const CONTENT_TYPES: ContentType[] = ["news", "evergreen", "series", "seasonal", "cultural"];

const TYPE_BADGE: Record<ContentType, { label: string; cls: string }> = {
  news: { label: "News", cls: "bg-sky-100 text-sky-800" },
  evergreen: { label: "Evergreen", cls: "bg-emerald-100 text-emerald-800" },
  series: { label: "Series", cls: "bg-violet-100 text-violet-800" },
  seasonal: { label: "Seasonal", cls: "bg-amber-100 text-amber-800" },
  cultural: { label: "Cultural", cls: "bg-rose-100 text-rose-800" },
};

/** Local YYYY-MM-DD key used to bucket topics into calendar days. */
function dayKey(iso: string): string {
  return new Date(iso).toLocaleDateString("en-CA");
}

/** Friendly heading for a day bucket: Today / Yesterday / "16 Jun 2026". */
function dayLabel(iso: string): string {
  const k = dayKey(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (k === today.toLocaleDateString("en-CA")) return "Today";
  if (k === yesterday.toLocaleDateString("en-CA")) return "Yesterday";
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

type Tab = "inbox" | "later" | "approved" | "rejected" | "completed";
type TypeFilter = "all" | ContentType;

/** Which bulk destinations make sense from each tab. */
const BULK_ACTIONS: Record<Tab, Array<{ status: Tab; label: string; cls: string }>> = {
  inbox: [
    { status: "rejected", label: "Reject", cls: "bg-red-100 text-red-800 hover:bg-red-200" },
    { status: "later", label: "Save for later", cls: "bg-violet-100 text-violet-800 hover:bg-violet-200" },
    { status: "approved", label: "Approve", cls: "bg-emerald-100 text-emerald-800 hover:bg-emerald-200" },
  ],
  later: [
    { status: "rejected", label: "Reject", cls: "bg-red-100 text-red-800 hover:bg-red-200" },
    { status: "approved", label: "Approve", cls: "bg-emerald-100 text-emerald-800 hover:bg-emerald-200" },
    { status: "inbox", label: "Back to inbox", cls: "border border-ink-mute/30 hover:bg-paper-warm" },
  ],
  approved: [
    { status: "rejected", label: "Reject", cls: "bg-red-100 text-red-800 hover:bg-red-200" },
    { status: "inbox", label: "Back to inbox", cls: "border border-ink-mute/30 hover:bg-paper-warm" },
  ],
  rejected: [{ status: "inbox", label: "Move to inbox", cls: "border border-ink-mute/30 hover:bg-paper-warm" }],
  completed: [{ status: "inbox", label: "Move to inbox", cls: "border border-ink-mute/30 hover:bg-paper-warm" }],
};

export default function InboxPage() {
  const [tab, setTab] = useState<Tab>("inbox");
  const [topics, setTopics] = useState<StoredTopic[]>([]);
  const [loading, setLoading] = useState(false);
  const [researching, setResearching] = useState(false);
  const [context, setContext] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showResearch, setShowResearch] = useState(false);
  const [showManual, setShowManual] = useState(false);
  const [options, setOptions] = useState<OptionsResponse | null>(null);
  const [manual, setManual] = useState({
    title: "",
    summary: "",
    viewerWorry: "",
    suggestedHost: "",
    suggestedIp: "",
    suggestedFormat: "",
    suggestedMode: "narrative" as "punch" | "narrative",
  });
  const [savingManual, setSavingManual] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [bulkBusy, setBulkBusy] = useState(false);
  const [editingDir, setEditingDir] = useState<string | null>(null);
  const [dirDraft, setDirDraft] = useState("");
  const [savingDir, setSavingDir] = useState(false);

  useEffect(() => {
    fetch("/api/options")
      .then((r) => r.json())
      .then((opts: OptionsResponse) => {
        setOptions(opts);
        setManual((m) => ({
          ...m,
          suggestedHost: m.suggestedHost || (opts.hosts[0]?.slug ?? ""),
          suggestedIp: m.suggestedIp || opts.ips[0],
          suggestedFormat: m.suggestedFormat || opts.formats[0],
        }));
      })
      .catch(() => {});
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setSelected(new Set());
    try {
      const r = await fetch(`/api/topics?status=${tab}`);
      const data = (await r.json()) as { topics: StoredTopic[] };
      setTopics(data.topics);
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function saveManual() {
    if (!manual.title || !manual.summary || !manual.viewerWorry) return;
    setSavingManual(true);
    setError(null);
    try {
      const r = await fetch("/api/topics", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(manual),
      });
      if (!r.ok) {
        const d = (await r.json().catch(() => ({}))) as { message?: string; error?: string };
        throw new Error(d.message ?? d.error ?? `HTTP ${r.status}`);
      }
      setManual({
        title: "",
        summary: "",
        viewerWorry: "",
        suggestedHost: options?.hosts[0]?.slug ?? "",
        suggestedIp: options?.ips[0] ?? "",
        suggestedFormat: options?.formats[0] ?? "",
        suggestedMode: "narrative",
      });
      setShowManual(false);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSavingManual(false);
    }
  }

  async function runResearch() {
    setResearching(true);
    setError(null);
    try {
      const r = await fetch("/api/research", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ context: context || undefined, count: 5 }),
      });
      if (!r.ok) {
        const d = (await r.json().catch(() => ({}))) as { message?: string; error?: string };
        throw new Error(d.message ?? d.error ?? `HTTP ${r.status}`);
      }
      setContext("");
      setShowResearch(false);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setResearching(false);
    }
  }

  async function updateStatus(id: string, status: Tab) {
    await fetch(`/api/topics/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status }),
    });
    refresh();
  }

  function startEditDir(t: StoredTopic) {
    setEditingDir(t.id);
    setDirDraft(t.direction ?? "");
  }

  async function saveDirection(id: string) {
    setSavingDir(true);
    try {
      await fetch(`/api/topics/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ direction: dirDraft.trim() }),
      });
      // update in place so we don't lose scroll/selection
      setTopics((prev) => prev.map((t) => (t.id === id ? { ...t, direction: dirDraft.trim() || undefined } : t)));
      setEditingDir(null);
      setDirDraft("");
    } finally {
      setSavingDir(false);
    }
  }

  /** Studio link that carries the host/IP/format + the team's direction steer as scriptwriter notes. */
  function studioHref(t: StoredTopic): string {
    const p = new URLSearchParams({
      topic: t.title,
      host: t.suggestedHost,
      ip: t.suggestedIp,
      format: t.suggestedFormat,
      mode: t.suggestedMode,
      id: t.id,
    });
    if (t.seriesPart) p.set("seriesPart", t.seriesPart);
    if (t.direction) p.set("notes", t.direction);
    return `/studio?${p.toString()}`;
  }

  // Per-type counts (before filtering) for the filter chips.
  const typeCounts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const t of topics) c[t.contentType ?? "evergreen"] = (c[t.contentType ?? "evergreen"] ?? 0) + 1;
    return c;
  }, [topics]);

  // Apply the content-type filter, then bucket by calendar day (newest day first).
  // Topics arrive score-sorted, so within each day they stay score-desc.
  const groups = useMemo(() => {
    const filtered = typeFilter === "all" ? topics : topics.filter((t) => (t.contentType ?? "evergreen") === typeFilter);
    const map = new Map<string, StoredTopic[]>();
    for (const t of filtered) {
      const k = dayKey(t.createdAt);
      const bucket = map.get(k);
      if (bucket) bucket.push(t);
      else map.set(k, [t]);
    }
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [topics, typeFilter]);

  const visibleIds = useMemo(() => groups.flatMap(([, list]) => list.map((t) => t.id)), [groups]);
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selected.has(id));

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setSelected(allVisibleSelected ? new Set() : new Set(visibleIds));
  }

  async function bulkSet(status: Tab) {
    const ids = [...selected];
    if (ids.length === 0) return;
    setBulkBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/topics", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ids, status }),
      });
      if (!r.ok) {
        const d = (await r.json().catch(() => ({}))) as { message?: string; error?: string };
        throw new Error(d.message ?? d.error ?? `HTTP ${r.status}`);
      }
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBulkBusy(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto">
      <header className="mb-6 flex items-baseline justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight mb-1">Topic Inbox</h1>
          <p className="text-ink-soft text-sm">
            Candidate topics, scored by the Researcher. Approve, reject, or hand to the Studio.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => {
              setShowManual((s) => !s);
              setShowResearch(false);
            }}
            className="border border-ink-mute/30 text-sm font-medium px-4 py-2 rounded hover:bg-paper-warm"
          >
            {showManual ? "Cancel" : "+ Add manually"}
          </button>
          <button
            onClick={() => {
              setShowResearch((s) => !s);
              setShowManual(false);
            }}
            className="bg-ink text-paper text-sm font-medium px-4 py-2 rounded hover:bg-ink-soft"
          >
            {showResearch ? "Cancel" : "+ Run Researcher"}
          </button>
        </div>
      </header>

      {showManual && options && (
        <div className="mb-6 border border-ink-mute/20 rounded-lg p-5 bg-paper space-y-3">
          <input
            value={manual.title}
            onChange={(e) => setManual({ ...manual, title: e.target.value })}
            placeholder="Short title — the viewer worry as a question"
            className="w-full border border-ink-mute/30 rounded p-2 text-sm bg-paper-warm"
          />
          <textarea
            value={manual.summary}
            onChange={(e) => setManual({ ...manual, summary: e.target.value })}
            placeholder="What this post would cover (2-3 sentences)"
            rows={2}
            className="w-full border border-ink-mute/30 rounded p-2 text-sm bg-paper-warm"
          />
          <input
            value={manual.viewerWorry}
            onChange={(e) => setManual({ ...manual, viewerWorry: e.target.value })}
            placeholder="The viewer's actual worry in their words"
            className="w-full border border-ink-mute/30 rounded p-2 text-sm bg-paper-warm"
          />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <select
              value={manual.suggestedHost}
              onChange={(e) => setManual({ ...manual, suggestedHost: e.target.value })}
              className="border border-ink-mute/30 rounded p-2 text-sm bg-paper-warm"
            >
              {options.hosts.map((h) => (
                <option key={h.slug} value={h.slug}>{h.name}</option>
              ))}
            </select>
            <select
              value={manual.suggestedIp}
              onChange={(e) => setManual({ ...manual, suggestedIp: e.target.value })}
              className="border border-ink-mute/30 rounded p-2 text-sm bg-paper-warm font-mono text-xs"
            >
              {options.ips.map((ip) => (
                <option key={ip} value={ip}>{ip}</option>
              ))}
            </select>
            <select
              value={manual.suggestedFormat}
              onChange={(e) => setManual({ ...manual, suggestedFormat: e.target.value })}
              className="border border-ink-mute/30 rounded p-2 text-sm bg-paper-warm font-mono text-xs"
            >
              {options.formats.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
            <select
              value={manual.suggestedMode}
              onChange={(e) => setManual({ ...manual, suggestedMode: e.target.value as "punch" | "narrative" })}
              className="border border-ink-mute/30 rounded p-2 text-sm bg-paper-warm"
            >
              <option value="punch">punch</option>
              <option value="narrative">narrative</option>
            </select>
          </div>
          <button
            onClick={saveManual}
            disabled={savingManual || !manual.title || !manual.summary || !manual.viewerWorry}
            className="bg-ink text-paper text-sm font-medium px-4 py-2 rounded disabled:bg-ink-mute/40"
          >
            {savingManual ? "Saving…" : "Add to inbox"}
          </button>
        </div>
      )}

      {showResearch && (
        <div className="mb-6 border border-ink-mute/20 rounded-lg p-5 bg-paper space-y-3">
          <p className="text-sm text-ink-soft">
            Paste in context (news, headlines, a theme), or leave blank to generate evergreen candidates from the IP catalogue.
          </p>
          <textarea
            value={context}
            onChange={(e) => setContext(e.target.value)}
            placeholder="e.g. paste 3-4 recent finance headlines, or 'monthly themes around tax-saving for FY end'"
            rows={4}
            className="w-full border border-ink-mute/30 rounded p-3 text-sm bg-paper-warm focus:outline-none focus:border-ink"
          />
          <button
            onClick={runResearch}
            disabled={researching}
            className="bg-ink text-paper text-sm font-medium px-4 py-2 rounded disabled:bg-ink-mute/40"
          >
            {researching ? "Researching (30-60s)…" : "Generate 5 candidates"}
          </button>
          {error && <p className="text-sm text-red-700 font-mono">{error}</p>}
        </div>
      )}

      <div className="flex gap-1 mb-4 border-b border-ink-mute/20">
        {(["inbox", "later", "approved", "rejected", "completed"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm capitalize transition border-b-2 ${
              tab === t ? "border-ink text-ink font-medium" : "border-transparent text-ink-mute hover:text-ink"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-ink-soft">Loading…</p>
      ) : topics.length === 0 ? (
        <div className="border border-dashed border-ink-mute/30 rounded-lg p-10 text-center text-ink-soft">
          <p className="text-sm">No topics in <code className="font-mono">{tab}</code>. Run the Researcher above.</p>
        </div>
      ) : (
        <>
          {/* Content-type filter chips */}
          <div className="flex flex-wrap items-center gap-1.5 mb-3">
            <button
              onClick={() => setTypeFilter("all")}
              className={`text-xs px-2.5 py-1 rounded-full border ${typeFilter === "all" ? "bg-ink text-paper border-ink" : "border-ink-mute/30 text-ink-mute hover:bg-paper-warm"}`}
            >
              All {topics.length}
            </button>
            {CONTENT_TYPES.filter((ct) => typeCounts[ct]).map((ct) => (
              <button
                key={ct}
                onClick={() => setTypeFilter(ct)}
                className={`text-xs px-2.5 py-1 rounded-full border ${typeFilter === ct ? "bg-ink text-paper border-ink" : "border-ink-mute/30 text-ink-mute hover:bg-paper-warm"}`}
              >
                {TYPE_BADGE[ct].label} {typeCounts[ct]}
              </button>
            ))}
          </div>

          {/* Toolbar: select-all + generate more */}
          <div className="flex items-center justify-between mb-3">
            <label className="flex items-center gap-2 text-xs text-ink-mute cursor-pointer select-none">
              <input type="checkbox" checked={allVisibleSelected} onChange={toggleAll} className="accent-ink h-4 w-4" />
              {selected.size > 0 ? `${selected.size} selected` : `Select all (${visibleIds.length})`}
            </label>
            {tab === "inbox" && (
              <button
                onClick={() => runResearch()}
                disabled={researching}
                className="text-xs border border-ink-mute/30 rounded px-3 py-1.5 hover:bg-paper-warm disabled:opacity-50"
              >
                {researching ? "Generating…" : "+ Generate 5 more"}
              </button>
            )}
          </div>

          {visibleIds.length === 0 ? (
            <p className="text-sm text-ink-mute italic py-6">No {TYPE_BADGE[typeFilter as ContentType]?.label.toLowerCase() ?? typeFilter} topics in this tab.</p>
          ) : (
            <div className="space-y-6 pb-24">
              {groups.map(([dayK, list]) => (
                <section key={dayK}>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-mute mb-2">
                    {dayLabel(list[0].createdAt)} <span className="font-normal text-ink-mute/60">· {list.length}</span>
                  </h2>
                  <ul className="space-y-3">
                    {list.map((t) => {
                      const ct = (t.contentType ?? "evergreen") as ContentType;
                      return (
                      <li
                        key={t.id}
                        className={`border rounded-lg bg-paper ${selected.has(t.id) ? "border-ink ring-1 ring-ink/15" : "border-ink-mute/20"}`}
                      >
                        <div className="flex gap-3 p-5">
                          <input
                            type="checkbox"
                            checked={selected.has(t.id)}
                            onChange={() => toggleOne(t.id)}
                            className="mt-1 accent-ink h-4 w-4 shrink-0"
                            aria-label={`Select ${t.title}`}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-baseline justify-between gap-3 mb-1.5">
                              <h3 className="font-medium leading-snug">{t.title}</h3>
                              <span className={`text-xs font-mono shrink-0 px-2 py-0.5 rounded ${
                                t.score >= 0.75 ? "bg-emerald-100 text-emerald-800" :
                                t.score >= 0.5 ? "bg-amber-100 text-amber-800" :
                                "bg-ink-mute/15 text-ink-mute"
                              }`}>
                                {(t.score * 100).toFixed(0)}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap mb-2">
                              <span className={`text-[10px] font-medium uppercase tracking-wide px-1.5 py-0.5 rounded ${TYPE_BADGE[ct].cls}`}>
                                {TYPE_BADGE[ct].label}
                              </span>
                              {t.seriesPart && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-violet-50 text-violet-700">
                                  {t.seriesKey ? `${t.seriesKey} · ` : ""}{t.seriesPart}
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-ink-soft mb-3 leading-relaxed">{t.summary}</p>
                            <p className="text-xs italic text-ink-soft mb-3">Viewer worry: &ldquo;{t.viewerWorry}&rdquo;</p>
                            <div className="text-xs text-ink-mute mb-3 space-x-2">
                              <span style={{ color: options?.hosts.find((h) => h.slug === t.suggestedHost)?.color }}>
                                {options?.hosts.find((h) => h.slug === t.suggestedHost)?.name ?? t.suggestedHost}
                              </span>
                              <span>·</span>
                              <code className="font-mono">{t.suggestedIp}</code>
                              <span>·</span>
                              <code className="font-mono">{t.suggestedFormat}</code>
                              <span>·</span>
                              <span>{t.suggestedMode}</span>
                            </div>

                            {t.whatWorks && (
                              <div className="text-xs bg-paper-warm border border-ink-mute/15 rounded p-2.5 mb-3">
                                <p className="font-medium uppercase tracking-wider text-ink-mute mb-1">What works</p>
                                <p className="text-ink-soft leading-relaxed">{t.whatWorks}</p>
                              </div>
                            )}

                            {t.sources && t.sources.length > 0 ? (
                              <div className="text-xs mb-3">
                                <p className="font-medium uppercase tracking-wider text-ink-mute mb-1">Sources ({t.sources.length})</p>
                                <ul className="space-y-1">
                                  {t.sources.map((s: TopicSource, i: number) => (
                                    <li key={i} className="text-ink-soft">
                                      <code className="font-mono text-xs">{s.source}</code> ·{" "}
                                      {s.url ? (
                                        <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline hover:text-ink">
                                          {s.title}
                                        </a>
                                      ) : (
                                        s.title
                                      )}
                                      {s.engagementNote && <span className="text-ink-mute"> — {s.engagementNote}</span>}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            ) : (
                              <p className="text-xs text-ink-mute italic mb-3">No specific source — {TYPE_BADGE[ct].label.toLowerCase()} topic.</p>
                            )}

                            <p className="text-xs text-ink-mute italic mb-3">
                              <strong>Fit score (LLM opinion):</strong> {(t.score * 100).toFixed(0)}/100 — {t.scoreReason}
                            </p>

                            <div className="flex gap-2 flex-wrap">
                              {tab === "inbox" && (
                                <>
                                  <button
                                    onClick={() => updateStatus(t.id, "approved")}
                                    className="text-xs px-3 py-1.5 bg-emerald-100 text-emerald-800 rounded hover:bg-emerald-200"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    onClick={() => updateStatus(t.id, "later")}
                                    className="text-xs px-3 py-1.5 bg-violet-100 text-violet-800 rounded hover:bg-violet-200"
                                  >
                                    Save for later
                                  </button>
                                  <button
                                    onClick={() => updateStatus(t.id, "rejected")}
                                    className="text-xs px-3 py-1.5 bg-red-100 text-red-800 rounded hover:bg-red-200"
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                              {tab === "later" && (
                                <>
                                  <button
                                    onClick={() => updateStatus(t.id, "approved")}
                                    className="text-xs px-3 py-1.5 bg-emerald-100 text-emerald-800 rounded hover:bg-emerald-200"
                                  >
                                    Approve now
                                  </button>
                                  <button
                                    onClick={() => updateStatus(t.id, "inbox")}
                                    className="text-xs px-3 py-1.5 border border-ink-mute/30 rounded hover:bg-paper-warm"
                                  >
                                    Back to inbox
                                  </button>
                                </>
                              )}
                              {tab === "approved" && (
                                <Link
                                  href={studioHref(t)}
                                  className="text-xs px-3 py-1.5 bg-ink text-paper rounded hover:bg-ink-soft"
                                >
                                  Open in Studio →
                                </Link>
                              )}
                              {(tab === "rejected" || tab === "completed") && (
                                <button
                                  onClick={() => updateStatus(t.id, "inbox")}
                                  className="text-xs px-3 py-1.5 border border-ink-mute/30 rounded hover:bg-paper-warm"
                                >
                                  Move back to inbox
                                </button>
                              )}
                            </div>

                            {/* Tweak direction — steer the angle; flows to the scriptwriter as notes */}
                            <div className="mt-3 border-t border-ink-mute/10 pt-2.5">
                              {editingDir === t.id ? (
                                <div className="space-y-2">
                                  <textarea
                                    value={dirDraft}
                                    onChange={(e) => setDirDraft(e.target.value)}
                                    placeholder="Steer the angle — e.g. 'at this income, focus less on the amount saved and more on building the habit, and on not feeling guilty about small joys / self-nurturing'"
                                    rows={3}
                                    className="w-full border border-ink-mute/30 rounded p-2 text-xs bg-paper-warm focus:outline-none focus:border-ink"
                                  />
                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => saveDirection(t.id)}
                                      disabled={savingDir}
                                      className="text-xs px-3 py-1.5 bg-ink text-paper rounded disabled:opacity-50"
                                    >
                                      {savingDir ? "Saving…" : "Save direction"}
                                    </button>
                                    <button
                                      onClick={() => {
                                        setEditingDir(null);
                                        setDirDraft("");
                                      }}
                                      className="text-xs px-3 py-1.5 text-ink-mute hover:text-ink"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              ) : t.direction ? (
                                <div className="text-xs">
                                  <p className="font-medium uppercase tracking-wider text-ink-mute mb-0.5">🎯 Your direction</p>
                                  <p className="text-ink-soft leading-relaxed">{t.direction}</p>
                                  <button onClick={() => startEditDir(t)} className="mt-1 text-ink-mute underline hover:text-ink">
                                    edit
                                  </button>
                                </div>
                              ) : (
                                <button onClick={() => startEditDir(t)} className="text-xs text-ink-mute hover:text-ink">
                                  + Tweak direction
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </>
      )}

      {/* Sticky bulk action bar */}
      {selected.size > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-ink-mute/20 bg-paper/95 backdrop-blur px-4 py-3 shadow-[0_-2px_12px_rgba(0,0,0,0.06)]">
          <div className="max-w-4xl mx-auto flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium">{selected.size} selected</span>
            <div className="flex-1" />
            {BULK_ACTIONS[tab].map((a) => (
              <button
                key={a.status}
                disabled={bulkBusy}
                onClick={() => bulkSet(a.status)}
                className={`text-xs px-3 py-1.5 rounded disabled:opacity-50 ${a.cls}`}
              >
                {a.label} ({selected.size})
              </button>
            ))}
            <button
              onClick={() => setSelected(new Set())}
              className="text-xs px-3 py-1.5 text-ink-mute hover:text-ink"
            >
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
