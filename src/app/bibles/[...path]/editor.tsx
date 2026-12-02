"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

interface BibleVersion {
  id: string;
  path: string;
  content: string;
  editedBy: string | null;
  editReason: string | null;
  createdAt: string;
}

export default function BibleEditor({ path }: { path: string }) {
  const [content, setContent] = useState<string>("");
  const [original, setOriginal] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<Date | null>(null);

  // History
  const [versions, setVersions] = useState<BibleVersion[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [previewVersion, setPreviewVersion] = useState<BibleVersion | null>(null);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/bible?path=${encodeURIComponent(path)}`)
      .then((r) => r.json())
      .then((data: { content?: string; error?: string }) => {
        if (data.error) throw new Error(data.error);
        setContent(data.content ?? "");
        setOriginal(data.content ?? "");
      })
      .catch((e) => setError(e instanceof Error ? e.message : String(e)))
      .finally(() => setLoading(false));
  }, [path]);

  useEffect(() => {
    if (!showHistory) return;
    fetch(`/api/bible/history?path=${encodeURIComponent(path)}`)
      .then((r) => r.json())
      .then((data: { versions?: BibleVersion[] }) => setVersions(data.versions ?? []))
      .catch(() => {});
  }, [showHistory, path, savedAt]);

  const dirty = content !== original;

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const resp = await fetch(`/api/bible?path=${encodeURIComponent(path)}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ content }),
      });
      if (!resp.ok) {
        const data = (await resp.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? `HTTP ${resp.status}`);
      }
      setOriginal(content);
      setSavedAt(new Date());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  async function restore(v: BibleVersion) {
    if (!confirm(`Restore version from ${new Date(v.createdAt).toLocaleString()}? Current content will be overwritten (and snapshotted).`)) return;
    setRestoring(true);
    try {
      const resp = await fetch("/api/bible/history", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ path, versionId: v.id, content: v.content }),
      });
      if (!resp.ok) {
        const data = (await resp.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? `HTTP ${resp.status}`);
      }
      setContent(v.content);
      setOriginal(v.content);
      setSavedAt(new Date());
      setPreviewVersion(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setRestoring(false);
    }
  }

  return (
    <article className="max-w-5xl mx-auto">
      <nav className="text-sm text-ink-mute mb-4">
        <Link href="/bibles" className="hover:text-ink">← Bibles</Link>
      </nav>

      <header className="mb-4 flex items-baseline justify-between gap-3">
        <p className="text-xs font-mono uppercase tracking-wider text-ink-mute">{path}</p>
        <div className="flex items-center gap-3">
          {savedAt && <span className="text-xs text-emerald-700">Saved at {savedAt.toLocaleTimeString()}</span>}
          {dirty && <span className="text-xs text-amber-700">Unsaved changes</span>}
          <button
            onClick={() => setShowHistory((s) => !s)}
            className="text-xs border border-ink-mute/30 rounded px-3 py-1.5 hover:bg-paper-warm"
          >
            {showHistory ? "Hide history" : "History"}
          </button>
          <button
            onClick={save}
            disabled={!dirty || saving || loading}
            className="bg-ink text-paper text-sm font-medium px-4 py-1.5 rounded disabled:bg-ink-mute/40 hover:bg-ink-soft"
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </header>

      {error && (
        <div className="mb-4 border border-red-300 bg-red-50 text-red-800 rounded p-3 text-sm font-mono">{error}</div>
      )}

      <div className={showHistory ? "grid grid-cols-3 gap-4" : ""}>
        <div className={showHistory ? "col-span-2" : ""}>
          {loading ? (
            <div className="text-ink-soft">Loading…</div>
          ) : (
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              spellCheck={false}
              className="w-full min-h-[70vh] font-mono text-sm bg-paper-warm border border-ink-mute/20 rounded p-5 leading-relaxed focus:outline-none focus:border-ink"
            />
          )}
        </div>

        {showHistory && (
          <aside className="col-span-1 border border-ink-mute/20 rounded p-3 bg-paper text-sm max-h-[70vh] overflow-y-auto">
            <h3 className="text-xs uppercase tracking-wider text-ink-mute mb-2">Version history</h3>
            {versions.length === 0 ? (
              <p className="text-ink-soft text-xs">No history yet. Save the file once and it&apos;ll show up here.</p>
            ) : (
              <ul className="space-y-2">
                {versions.map((v) => (
                  <li key={v.id} className="border-b border-ink-mute/10 pb-2 last:border-0">
                    <p className="text-xs">
                      <strong>{new Date(v.createdAt).toLocaleString()}</strong>
                    </p>
                    <p className="text-xs text-ink-mute">
                      by {v.editedBy ?? "unknown"} · {v.content.length} bytes
                    </p>
                    {v.editReason && <p className="text-xs italic text-ink-soft mt-1">{v.editReason}</p>}
                    <div className="flex gap-2 mt-2">
                      <button
                        onClick={() => setPreviewVersion(v === previewVersion ? null : v)}
                        className="text-xs border border-ink-mute/30 rounded px-2 py-0.5 hover:bg-paper-warm"
                      >
                        {previewVersion?.id === v.id ? "Close preview" : "Preview"}
                      </button>
                      <button
                        onClick={() => restore(v)}
                        disabled={restoring}
                        className="text-xs bg-ink text-paper rounded px-2 py-0.5 disabled:bg-ink-mute/40"
                      >
                        Restore
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        )}
      </div>

      {previewVersion && (
        <div className="mt-6 border border-amber-300 bg-amber-50/50 rounded p-4">
          <p className="text-xs uppercase tracking-wider text-amber-800 mb-2">
            Previewing version from {new Date(previewVersion.createdAt).toLocaleString()}
          </p>
          <pre className="font-mono text-xs whitespace-pre-wrap leading-relaxed max-h-96 overflow-y-auto bg-white border border-amber-200 rounded p-3">
            {previewVersion.content}
          </pre>
        </div>
      )}

      <p className="text-xs text-ink-mute mt-3">
        Changes save directly to the markdown file. Each save also creates a versioned snapshot in <code>bible_history</code>. Restore brings back any prior version.
      </p>
    </article>
  );
}
