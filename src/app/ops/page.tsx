import { listCronRuns } from "@/lib/persistence/cron-runs";
import { recentSignalsBySource } from "@/lib/persistence/research-signals";

export const dynamic = "force-dynamic";

const CRON_SCHEDULE: Record<string, string> = {
  "research-ingest": "Daily · 03:00 UTC",
  "competitor-monitor": "Daily · 03:30 UTC",
  "researcher": "Daily · 04:30 UTC",
  "scheduled-publisher": "Every 5 minutes",
  "analyst-weekly": "Monday · 05:00 UTC",
};

export default async function OpsPage() {
  const [runs, signals] = await Promise.all([
    listCronRuns(undefined, 100).catch(() => []),
    recentSignalsBySource().catch(() => []),
  ]);

  // Latest run per route
  const latestByRoute = new Map<string, (typeof runs)[number]>();
  for (const r of runs) {
    if (!latestByRoute.has(r.route)) latestByRoute.set(r.route, r);
  }

  return (
    <div>
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight mb-1">Ops</h1>
        <p className="text-ink-soft text-sm">Cron runs, scraper signals, integration heartbeats.</p>
      </header>

      <section className="mb-8">
        <h2 className="text-sm font-medium uppercase tracking-wider text-ink-mute mb-3">Cron jobs</h2>
        <div className="border border-ink-mute/20 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-paper-warm text-xs uppercase tracking-wider text-ink-mute">
              <tr>
                <th className="text-left px-4 py-2">Route</th>
                <th className="text-left px-4 py-2">Schedule</th>
                <th className="text-left px-4 py-2">Last status</th>
                <th className="text-left px-4 py-2">Last run</th>
                <th className="text-left px-4 py-2">Duration</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(CRON_SCHEDULE).map(([route, schedule]) => {
                const last = latestByRoute.get(route);
                const status = last?.status ?? "never";
                const statusCls =
                  status === "ok"
                    ? "text-emerald-700"
                    : status === "error"
                      ? "text-red-700"
                      : status === "running"
                        ? "text-amber-700"
                        : "text-ink-mute";
                return (
                  <tr key={route} className="border-t border-ink-mute/10">
                    <td className="px-4 py-2 font-mono text-xs">{route}</td>
                    <td className="px-4 py-2 text-xs text-ink-soft">{schedule}</td>
                    <td className={`px-4 py-2 text-xs font-medium ${statusCls}`}>{status}</td>
                    <td className="px-4 py-2 text-xs text-ink-mute">
                      {last ? new Date(last.startedAt).toLocaleString() : "—"}
                    </td>
                    <td className="px-4 py-2 text-xs text-ink-mute">
                      {last?.durationMs ? `${(last.durationMs / 1000).toFixed(1)}s` : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mb-8">
        <h2 className="text-sm font-medium uppercase tracking-wider text-ink-mute mb-3">Research signals (scraped from news + Reddit)</h2>
        {signals.length === 0 ? (
          <div className="border border-dashed border-ink-mute/30 rounded-lg p-6 text-center text-ink-soft text-sm">
            <p>No signals yet. Trigger the research-ingest cron to populate.</p>
          </div>
        ) : (
          <div className="border border-ink-mute/20 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-paper-warm text-xs uppercase tracking-wider text-ink-mute">
                <tr>
                  <th className="text-left px-4 py-2">Source</th>
                  <th className="text-right px-4 py-2">Signals</th>
                  <th className="text-left px-4 py-2">Last seen</th>
                </tr>
              </thead>
              <tbody>
                {signals.sort((a, b) => b.count - a.count).map((s) => (
                  <tr key={s.source} className="border-t border-ink-mute/10">
                    <td className="px-4 py-2 font-mono text-xs">{s.source}</td>
                    <td className="px-4 py-2 text-right">{s.count}</td>
                    <td className="px-4 py-2 text-xs text-ink-mute">
                      {s.lastSeen ? new Date(s.lastSeen).toLocaleString() : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className="text-sm font-medium uppercase tracking-wider text-ink-mute mb-3">Recent cron run log</h2>
        {runs.length === 0 ? (
          <div className="border border-dashed border-ink-mute/30 rounded-lg p-6 text-center text-ink-soft text-sm">
            <p>No cron runs yet.</p>
          </div>
        ) : (
          <ul className="space-y-1 text-xs">
            {runs.slice(0, 30).map((r) => (
              <li
                key={r.id}
                className={`border-l-2 pl-3 py-1 ${
                  r.status === "ok"
                    ? "border-emerald-500"
                    : r.status === "error"
                      ? "border-red-500"
                      : "border-amber-500"
                }`}
              >
                <span className="font-mono">{r.route}</span> · {r.status} ·{" "}
                <span className="text-ink-mute">{new Date(r.startedAt).toLocaleString()}</span>
                {r.error && <span className="text-red-700"> · {r.error}</span>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
