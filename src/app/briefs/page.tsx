import { HostTag } from "@/components/host-tag";
import Link from "next/link";

import { listBundles } from "@/lib/bundles";
import { listPostsByStatus } from "@/lib/persistence/posts";

export const dynamic = "force-dynamic";

const TABS: Array<{ key: string; label: string }> = [
  { key: "all", label: "All" },
  { key: "draft", label: "Draft" },
  { key: "review_needed", label: "Needs review" },
  { key: "ready", label: "Ready" },
  { key: "scheduled", label: "Scheduled" },
  { key: "published", label: "Published" },
];

const STATUS_LABEL: Record<string, { label: string; cls: string }> = {
  draft: { label: "Draft", cls: "bg-ink-mute/15 text-ink-soft" },
  review_needed: { label: "Needs review", cls: "bg-amber-100 text-amber-800" },
  ready: { label: "Ready", cls: "bg-blue-100 text-blue-800" },
  scheduled: { label: "Scheduled", cls: "bg-violet-100 text-violet-800" },
  published: { label: "Published", cls: "bg-emerald-100 text-emerald-800" },
};

export default async function BriefsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const filter = status ?? "all";

  let items: Array<{ id: string; topic: string; host: string; ip: string; status: string }> = [];

  if (filter === "all") {
    const bundles = await listBundles();
    items = bundles.map((b) => ({
      id: b.id,
      topic: b.topic,
      host: b.host,
      ip: b.ip,
      status: b.ready ? "review_needed" : "draft",
    }));
  } else {
    const posts = await listPostsByStatus(filter);
    items = posts.map((p) => ({
      id: p.scriptId,
      topic: p.script.topicTitle,
      host: p.script.host,
      ip: p.script.ipSlug,
      status: p.status,
    }));
  }

  return (
    <div>
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight mb-1">Editor Briefs</h1>
        <p className="text-ink-soft text-sm">
          Open a brief, share its URL with the editor. They&apos;ll paste their cut video link there.
        </p>
      </header>

      <div className="flex flex-wrap gap-1 mb-4 border-b border-ink-mute/20">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={t.key === "all" ? "/briefs" : `/briefs?status=${t.key}`}
            className={`px-4 py-2 text-sm transition border-b-2 ${
              filter === t.key
                ? "border-ink text-ink font-medium"
                : "border-transparent text-ink-mute hover:text-ink"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="border border-dashed border-ink-mute/30 rounded-lg p-10 text-center text-ink-soft">
          <p className="text-sm">No bundles in this view.</p>
        </div>
      ) : (
        <ul className="divide-y divide-ink-mute/15 border border-ink-mute/20 rounded-lg overflow-hidden">
          {items.map((b) => {
            const badge = STATUS_LABEL[b.status] ?? STATUS_LABEL.draft;
            return (
              <li key={b.id}>
                <Link href={`/brief/${b.id}`} className="block px-5 py-4 hover:bg-paper-warm transition">
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{b.topic}</p>
                      <p className="text-sm text-ink-mute mt-0.5">
                        <HostTag slug={b.host} />
                        {" · "}
                        <code className="font-mono text-xs">{b.ip}</code>
                      </p>
                    </div>
                    <span className={`shrink-0 text-xs px-2 py-1 rounded ${badge.cls}`}>{badge.label}</span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
