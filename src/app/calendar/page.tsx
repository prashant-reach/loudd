import Link from "next/link";

import { listBundles } from "@/lib/bundles";

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  const bundles = await listBundles();

  // group by date
  const byDate = bundles.reduce<Record<string, typeof bundles>>((acc, b) => {
    const key = b.createdAt.toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric" });
    (acc[key] = acc[key] ?? []).push(b);
    return acc;
  }, {});

  return (
    <div className="max-w-3xl mx-auto">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight mb-1">Calendar</h1>
        <p className="text-ink-soft text-sm">
          Posts grouped by scheduled date (or creation date if not yet scheduled). Schedule from the brief page.
        </p>
      </header>

      {Object.keys(byDate).length === 0 ? (
        <div className="border border-dashed border-ink-mute/30 rounded-lg p-10 text-center text-ink-soft">
          <p className="text-sm">No bundles yet. Generate one in the <a href="/studio" className="text-ink underline">Studio</a>.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(byDate).map(([date, items]) => (
            <section key={date}>
              <h2 className="text-xs font-medium uppercase tracking-wider text-ink-mute mb-2">{date}</h2>
              <ul className="space-y-1">
                {items.map((b) => (
                  <li key={b.id}>
                    <Link
                      href={`/brief/${b.id}`}
                      className="block border border-ink-mute/15 rounded px-4 py-3 hover:bg-paper-warm transition"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="truncate">{b.topic}</span>
                        <span className="text-xs text-ink-mute shrink-0">
                          {b.host} · {b.ip}
                        </span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
