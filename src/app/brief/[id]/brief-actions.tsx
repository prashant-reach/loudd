"use client";

import { useEffect, useState } from "react";

type PostState = {
  status: string;
  videoAssetUrl: string | null;
  cutApprovedAt: string | null;
  scheduledFor: string | null;
  publishedAt: string | null;
};

export function BriefActions({ id, initialPostState }: { id: string; initialPostState: PostState | null }) {
  const [post, setPost] = useState<PostState | null>(initialPostState);
  const [error, setError] = useState<string | null>(null);

  // Video URL paste
  const [videoUrl, setVideoUrl] = useState(initialPostState?.videoAssetUrl ?? "");
  const [savingVideo, setSavingVideo] = useState(false);

  // Approve cut
  const [approvingCut, setApprovingCut] = useState(false);

  // Schedule
  const [scheduleDateTime, setScheduleDateTime] = useState("");
  const [scheduling, setScheduling] = useState(false);

  // A/B variant
  const [hypothesis, setHypothesis] = useState("");
  const [generatingVariant, setGeneratingVariant] = useState(false);
  const [variantResult, setVariantResult] = useState<{ variantHypothesisTest: string; script: unknown } | null>(null);

  useEffect(() => {
    if (initialPostState) setPost(initialPostState);
  }, [initialPostState]);

  async function attachVideo() {
    if (!videoUrl.trim()) return;
    setSavingVideo(true);
    setError(null);
    try {
      const r = await fetch(`/api/brief/${id}/video`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ videoUrl, uploadedBy: "editor" }),
      });
      const data = (await r.json()) as { ok?: boolean; post?: PostState; message?: string; error?: string };
      if (!r.ok || !data.ok) throw new Error(data.message ?? data.error ?? `HTTP ${r.status}`);
      if (data.post) setPost(data.post);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSavingVideo(false);
    }
  }

  async function doApproveCut() {
    setApprovingCut(true);
    setError(null);
    try {
      const r = await fetch(`/api/brief/${id}/approve-cut`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = (await r.json()) as { ok?: boolean; post?: PostState; message?: string; error?: string };
      if (!r.ok || !data.ok) throw new Error(data.message ?? data.error ?? `HTTP ${r.status}`);
      if (data.post) setPost(data.post);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setApprovingCut(false);
    }
  }

  async function doSchedule() {
    if (!scheduleDateTime) return;
    setScheduling(true);
    setError(null);
    try {
      const iso = new Date(scheduleDateTime).toISOString();
      const r = await fetch(`/api/brief/${id}/schedule`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ scheduledFor: iso }),
      });
      const data = (await r.json()) as { ok?: boolean; post?: PostState; message?: string; error?: string };
      if (!r.ok || !data.ok) throw new Error(data.message ?? data.error ?? `HTTP ${r.status}`);
      if (data.post) setPost(data.post);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setScheduling(false);
    }
  }

  async function generateVariant() {
    if (!hypothesis.trim()) return;
    setGeneratingVariant(true);
    setError(null);
    try {
      const r = await fetch("/api/variant", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ bundleId: id, hypothesis }),
      });
      const data = (await r.json()) as { variant?: { variantHypothesisTest: string; script: unknown }; message?: string; error?: string };
      if (!r.ok || !data.variant) throw new Error(data.message ?? data.error ?? `HTTP ${r.status}`);
      setVariantResult(data.variant);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setGeneratingVariant(false);
    }
  }

  const status = post?.status ?? "draft";
  const hasVideo = Boolean(post?.videoAssetUrl);
  const cutApproved = Boolean(post?.cutApprovedAt);
  const isScheduled = Boolean(post?.scheduledFor);
  const isPublished = status === "published";

  // Min datetime = now + 5 min
  const minDateTime = (() => {
    const d = new Date(Date.now() + 5 * 60 * 1000);
    return d.toISOString().slice(0, 16);
  })();

  return (
    <div className="mt-8 mb-6 border border-ink-mute/20 rounded-lg p-5 bg-paper space-y-5">
      <header className="flex items-center justify-between">
        <h3 className="text-sm font-medium uppercase tracking-wider text-ink-mute">Production flow</h3>
        <StatusBadge status={status} />
      </header>

      {/* Step 1: editor uploads cut video URL */}
      <Step
        n="1"
        title="Editor: paste your cut video link"
        done={hasVideo}
        helper={hasVideo ? `Video: ${post?.videoAssetUrl?.slice(0, 60)}…` : "Google Drive / Dropbox / any public URL — just needs to be accessible by Meta when publishing."}
      >
        <div className="flex gap-2">
          <input
            type="url"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder="https://drive.google.com/file/d/…"
            className="flex-1 border border-ink-mute/30 rounded p-2 text-sm bg-paper-warm focus:outline-none focus:border-ink"
          />
          <button
            onClick={attachVideo}
            disabled={savingVideo || !videoUrl.trim() || isPublished}
            className="bg-ink text-paper text-sm font-medium px-4 rounded disabled:bg-ink-mute/40"
          >
            {savingVideo ? "Saving…" : hasVideo ? "Update" : "Attach"}
          </button>
        </div>
      </Step>

      {/* Step 2: team approves the cut */}
      <Step
        n="2"
        title="Team: approve the cut"
        done={cutApproved}
        disabled={!hasVideo}
        helper={cutApproved ? "Cut approved — ready to schedule." : hasVideo ? "Watch the cut, then approve to enable scheduling." : "Waiting on editor's video link."}
      >
        {hasVideo && (
          <a
            href={post!.videoAssetUrl!}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-xs underline text-ink-soft mr-3"
          >
            Open video ↗
          </a>
        )}
        <button
          onClick={doApproveCut}
          disabled={!hasVideo || cutApproved || approvingCut || isPublished}
          className="bg-ink text-paper text-sm font-medium px-4 py-1.5 rounded disabled:bg-ink-mute/40"
        >
          {approvingCut ? "Approving…" : cutApproved ? "✓ Approved" : "Approve cut"}
        </button>
      </Step>

      {/* Step 3: schedule */}
      <Step
        n="3"
        title="Team: schedule the post"
        done={isScheduled || isPublished}
        disabled={!cutApproved}
        helper={
          isPublished
            ? `Published at ${new Date(post!.publishedAt!).toLocaleString()}.`
            : isScheduled
              ? `Scheduled for ${new Date(post!.scheduledFor!).toLocaleString()}.`
              : cutApproved
                ? "Pick a date and time. The publisher cron picks it up."
                : "Waiting on cut approval."
        }
      >
        {!isScheduled && !isPublished && (
          <div className="flex gap-2">
            <input
              type="datetime-local"
              value={scheduleDateTime}
              min={minDateTime}
              onChange={(e) => setScheduleDateTime(e.target.value)}
              disabled={!cutApproved}
              className="flex-1 border border-ink-mute/30 rounded p-2 text-sm bg-paper-warm disabled:opacity-50"
            />
            <button
              onClick={doSchedule}
              disabled={!cutApproved || !scheduleDateTime || scheduling}
              className="bg-ink text-paper text-sm font-medium px-4 rounded disabled:bg-ink-mute/40"
            >
              {scheduling ? "Scheduling…" : "Schedule"}
            </button>
          </div>
        )}
      </Step>

      <details className="border-t border-ink-mute/15 pt-4">
        <summary className="text-sm cursor-pointer text-ink-soft hover:text-ink">
          Generate an A/B variant of this script
        </summary>
        <div className="mt-3 space-y-2">
          <input
            value={hypothesis}
            onChange={(e) => setHypothesis(e.target.value)}
            placeholder="e.g. 'shorter hook' or 'punch mode instead of narrative'"
            className="w-full border border-ink-mute/30 rounded p-2 text-sm bg-paper-warm"
          />
          <button
            onClick={generateVariant}
            disabled={generatingVariant || hypothesis.trim().length < 8}
            className="text-sm bg-ink text-paper rounded px-4 py-1.5 disabled:bg-ink-mute/40"
          >
            {generatingVariant ? "Generating (60s)…" : "Generate variant"}
          </button>

          {variantResult && (
            <div className="mt-3 border border-ink-mute/15 rounded p-3 bg-paper-warm text-sm">
              <p className="font-medium text-xs uppercase tracking-wider text-ink-mute mb-1">Variant tests:</p>
              <p className="italic mb-3">{variantResult.variantHypothesisTest}</p>
              <pre className="font-mono text-xs whitespace-pre-wrap overflow-x-auto max-h-80">
                {JSON.stringify(variantResult.script, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </details>

      {error && <p className="text-xs text-red-700 font-mono">{error}</p>}
    </div>
  );
}

function Step({
  n,
  title,
  done,
  disabled,
  helper,
  children,
}: {
  n: string;
  title: string;
  done?: boolean;
  disabled?: boolean;
  helper?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`flex gap-4 ${disabled ? "opacity-50" : ""}`}>
      <div
        className={`shrink-0 w-6 h-6 rounded-full text-xs flex items-center justify-center font-medium ${
          done ? "bg-emerald-100 text-emerald-800" : "bg-ink-mute/15 text-ink-mute"
        }`}
      >
        {done ? "✓" : n}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium mb-1">{title}</p>
        {helper && <p className="text-xs text-ink-mute mb-2">{helper}</p>}
        {children}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    draft: { label: "Draft", cls: "bg-ink-mute/15 text-ink-soft" },
    review_needed: { label: "Review needed", cls: "bg-amber-100 text-amber-800" },
    ready: { label: "Ready to schedule", cls: "bg-blue-100 text-blue-800" },
    scheduled: { label: "Scheduled", cls: "bg-violet-100 text-violet-800" },
    published: { label: "Published", cls: "bg-emerald-100 text-emerald-800" },
    killed: { label: "Killed", cls: "bg-red-100 text-red-800" },
  };
  const m = map[status] ?? { label: status, cls: "bg-ink-mute/15 text-ink-soft" };
  return <span className={`text-xs px-2 py-1 rounded ${m.cls}`}>{m.label}</span>;
}
