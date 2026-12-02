import { HostTag } from "@/components/host-tag";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { latestSnapshotByPost, listRecentPublished } from "@/lib/persistence/performance";

export const dynamic = "force-dynamic";

interface AnalystReportFile {
  window: string;
  summary: string;
  topPosts: Array<{ id: string; topic: string; reason: string }>;
  underperformers: Array<{ id: string; topic: string; reason: string }>;
  suggestions: Array<{
    category: string;
    observation: string;
    proposed_edit: string;
    confidence: "low" | "medium" | "high";
    evidence: string[];
  }>;
  generatedAt?: string;
}

function loadLatestAnalystReport(): AnalystReportFile | null {
  const p = join(process.cwd(), "generated", "analyst", "latest.json");
  if (!existsSync(p)) return null;
  try {
    return JSON.parse(readFileSync(p, "utf-8")) as AnalystReportFile;
  } catch {
    return null;
  }
}

export default async function AnalyticsPage() {
  const report = loadLatestAnalystReport();
  const recent = await listRecentPublished(30).catch(() => []);
  const snapshots = await latestSnapshotByPost().catch(() => new Map());

  const enriched = recent.map((r) => {
    const s = snapshots.get(r.postId);
    return {
      ...r,
      views: s?.views ?? null,
      saves: s?.saves ?? null,
      shares: s?.shares ?? null,
      comments: s?.comments ?? null,
      followsFromPost: s?.followsFromPost ?? null,
      avgWatchSeconds: s?.avgWatchSeconds ?? null,
    };
  });

  const totals = enriched.reduce(
    (acc, r) => ({
      views: acc.views + (r.views ?? 0),
      saves: acc.saves + (r.saves ?? 0),
      shares: acc.shares + (r.shares ?? 0),
      follows: acc.follows + (r.followsFromPost ?? 0),
    }),
    { views: 0, saves: 0, shares: 0, follows: 0 },
  );

  return (
    <div>
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight mb-1">Analytics</h1>
        <p className="text-ink-soft text-sm">
          Published-post performance + the Analyst&apos;s weekly read on what&apos;s working.
          Data flows in from the weekly cron via IG Graph API insights.
        </p>
      </header>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        <Stat label="Posts (30d)" value={enriched.length} />
        <Stat label="Total views" value={totals.views.toLocaleString()} />
        <Stat label="Total saves" value={totals.saves.toLocaleString()} accent="emerald" />
        <Stat label="Follows from posts" value={totals.follows.toLocaleString()} accent="amber" />
      </section>

      {report ? (
        <section className="mb-8 border border-ink-mute/20 rounded-lg p-5 bg-paper">
          <h2 className="text-sm font-medium uppercase tracking-wider text-ink-mute mb-3">Analyst report ({report.window})</h2>
          <p className="text-sm leading-relaxed mb-4">{report.summary}</p>

          {report.topPosts.length > 0 && (
            <div className="mb-4">
              <h3 className="text-xs uppercase tracking-wider text-ink-mute mb-1">Top posts</h3>
              <ul className="text-sm space-y-1">
                {report.topPosts.map((p, i) => (
                  <li key={i}>
                    <strong>{p.topic}</strong> — <span className="text-ink-soft">{p.reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {report.suggestions.length > 0 && (
            <div>
              <h3 className="text-xs uppercase tracking-wider text-ink-mute mb-2">Proposed bible edits</h3>
              <ul className="space-y-2">
                {report.suggestions.map((s, i) => (
                  <li key={i} className="border-l-2 border-ink-mute/30 pl-3 text-sm">
                    <p className="font-medium">
                      <code className="font-mono text-xs">{s.category}</code>
                      <span className={`ml-2 text-xs px-2 py-0.5 rounded ${
                        s.confidence === "high"
                          ? "bg-emerald-100 text-emerald-800"
                          : s.confidence === "medium"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-ink-mute/15 text-ink-mute"
                      }`}>
                        {s.confidence}
                      </span>
                    </p>
                    <p className="text-ink-soft mt-1">{s.observation}</p>
                    <p className="italic mt-1">→ {s.proposed_edit}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      ) : (
        <section className="mb-8 border border-dashed border-ink-mute/30 rounded-lg p-8 text-center text-ink-soft text-sm">
          <p>No Analyst report yet. Runs weekly via cron — or trigger manually with a published post in the system.</p>
        </section>
      )}

      <section>
        <h2 className="text-sm font-medium uppercase tracking-wider text-ink-mute mb-3">Recent published (30d)</h2>
        {enriched.length === 0 ? (
          <div className="border border-dashed border-ink-mute/30 rounded-lg p-8 text-center text-ink-soft text-sm">
            <p>No published posts yet.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-xs uppercase tracking-wider text-ink-mute border-b border-ink-mute/15">
              <tr>
                <th className="text-left py-2">Topic</th>
                <th className="text-left py-2">Host</th>
                <th className="text-right py-2">Views</th>
                <th className="text-right py-2">Saves</th>
                <th className="text-right py-2">Shares</th>
                <th className="text-right py-2">Follows</th>
                <th className="text-right py-2">Avg watch</th>
              </tr>
            </thead>
            <tbody>
              {enriched.map((r) => (
                <tr key={r.postId} className="border-b border-ink-mute/10">
                  <td className="py-2 truncate max-w-xs">{r.topicTitle}</td>
                  <td className="py-2"><HostTag slug={r.host} /></td>
                  <td className="py-2 text-right">{r.views?.toLocaleString() ?? "—"}</td>
                  <td className="py-2 text-right">{r.saves?.toLocaleString() ?? "—"}</td>
                  <td className="py-2 text-right">{r.shares?.toLocaleString() ?? "—"}</td>
                  <td className="py-2 text-right">{r.followsFromPost?.toLocaleString() ?? "—"}</td>
                  <td className="py-2 text-right">{r.avgWatchSeconds ? `${r.avgWatchSeconds.toFixed(1)}s` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string | number; accent?: "emerald" | "amber" }) {
  const tone = accent === "emerald" ? "text-emerald-700" : accent === "amber" ? "text-amber-700" : "text-ink";
  return (
    <div className="border border-ink-mute/20 rounded-lg p-4 bg-paper">
      <p className="text-xs uppercase tracking-wider text-ink-mute mb-1">{label}</p>
      <p className={`text-2xl font-semibold ${tone}`}>{value}</p>
    </div>
  );
}
