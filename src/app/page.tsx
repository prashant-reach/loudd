import { loadChannel } from "@/config/channel";
import { HostTag } from "@/components/host-tag";
import Link from "next/link";

import { listBundles } from "@/lib/persistence/bundles";
import { listTopics } from "@/lib/persistence/topics";

export const dynamic = "force-dynamic";

async function getCounts() {
  try {
    const [bundles, inbox, approved] = await Promise.all([
      listBundles(),
      listTopics("inbox"),
      listTopics("approved"),
    ]);
    return {
      totalBundles: bundles.length,
      bundlesReady: bundles.filter((b) => b.ready).length,
      topicsInInbox: inbox.length,
      topicsApproved: approved.length,
      recent: bundles.slice(0, 5),
    };
  } catch {
    return {
      totalBundles: 0,
      bundlesReady: 0,
      topicsInInbox: 0,
      topicsApproved: 0,
      recent: [] as Awaited<ReturnType<typeof listBundles>>,
    };
  }
}

function getIntegrationStatus() {
  return {
    anthropic: Boolean(process.env.ANTHROPIC_API_KEY),
    supabase: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    database: Boolean(process.env.DATABASE_URL),
    instagram: Boolean(process.env.IG_BUSINESS_ACCOUNT_ID && process.env.IG_LONG_LIVED_TOKEN),
    youtube: Boolean(process.env.YOUTUBE_API_KEY),
  };
}

export default async function HomePage() {
  const counts = await getCounts();
  const integrations = getIntegrationStatus();
  const channel = loadChannel();

  return (
    <div className="space-y-10">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight mb-2">Loudd</h1>
        <p className="text-ink-soft max-w-2xl leading-relaxed">
          Open-source AI content studio. Currently running{" "}
          <span className="text-ink">{channel.name}</span>
          {channel.handle ? ` (${channel.handle})` : ""}, a {channel.platform} channel about{" "}
          {channel.niche}. Edit <code className="text-xs">bible/channel.md</code> to make it yours.
        </p>
      </section>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Bundles generated" value={counts.totalBundles} />
        <StatCard label="Ready for review" value={counts.bundlesReady} accent="emerald" />
        <StatCard label="Topics in inbox" value={counts.topicsInInbox} />
        <StatCard label="Topics approved" value={counts.topicsApproved} accent="amber" />
      </section>

      <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <DashCard href="/inbox" title="Topic Inbox" desc="Research candidates waiting for approval" />
        <DashCard href="/studio" title="Script Studio" desc="Generate a content bundle from a topic" />
        <DashCard href="/calendar" title="Calendar" desc="What's scheduled this week" />
        <DashCard href="/briefs" title="Editor Briefs" desc="Shareable briefs for the video editor" />
        <DashCard href="/bibles" title="Bibles" desc="Voice, hosts, formats, IPs — the brain" />
        <DashCard href="/manager" title="Manager Chat" desc="Talk to the orchestrator agent" />
      </section>

      {counts.recent.length > 0 && (
        <section>
          <h2 className="text-sm font-medium uppercase tracking-wider text-ink-mute mb-3">Recent bundles</h2>
          <ul className="divide-y divide-ink-mute/15 border border-ink-mute/20 rounded-lg overflow-hidden">
            {counts.recent.map((b) => (
              <li key={b.id}>
                <Link href={`/brief/${b.id}`} className="block px-4 py-3 hover:bg-paper-warm transition">
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate text-sm">{b.topic}</p>
                    <p className="text-xs text-ink-mute shrink-0">
                      <HostTag slug={b.host} />
                      {" · "}
                      <code className="font-mono">{b.ip}</code>
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="border-t border-ink-mute/20 pt-6">
        <h2 className="text-sm font-medium uppercase tracking-wider text-ink-mute mb-3">Integrations</h2>
        <ul className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-sm">
          <IntegrationBadge label="Anthropic" ok={integrations.anthropic} />
          <IntegrationBadge label="Supabase" ok={integrations.supabase} />
          <IntegrationBadge label="Database" ok={integrations.database} />
          <IntegrationBadge label="YouTube API" ok={integrations.youtube} />
          <IntegrationBadge label="IG publishing" ok={integrations.instagram} />
        </ul>
        <p className="text-xs text-ink-mute mt-3">
          Missing integrations are graceful — endpoints either mock the response or use disk fallback.
        </p>
        <form action="/api/demo" method="POST" className="mt-3">
          <button
            type="submit"
            className="text-xs border border-ink-mute/30 rounded px-3 py-2 hover:bg-paper-warm"
          >
            ⚡ Generate demo bundle (no API call)
          </button>
        </form>
      </section>
    </div>
  );
}

function StatCard({ label, value, accent }: { label: string; value: number; accent?: "emerald" | "amber" }) {
  const tone =
    accent === "emerald" ? "text-emerald-700" : accent === "amber" ? "text-amber-700" : "text-ink";
  return (
    <div className="border border-ink-mute/20 rounded-lg p-4 bg-paper">
      <p className="text-xs uppercase tracking-wider text-ink-mute mb-1">{label}</p>
      <p className={`text-2xl font-semibold ${tone}`}>{value}</p>
    </div>
  );
}

function DashCard({ href, title, desc }: { href: string; title: string; desc: string }) {
  return (
    <Link
      href={href}
      className="block border border-ink-mute/20 rounded-lg p-5 hover:border-ink-mute/60 transition"
    >
      <h3 className="font-medium mb-1">{title}</h3>
      <p className="text-sm text-ink-soft">{desc}</p>
    </Link>
  );
}

function IntegrationBadge({ label, ok }: { label: string; ok: boolean }) {
  return (
    <li className={`px-3 py-2 rounded border ${ok ? "border-emerald-300 bg-emerald-50" : "border-ink-mute/20 bg-paper-warm"}`}>
      <span className="text-xs font-medium">{label}</span>
      <span className={`block text-xs ${ok ? "text-emerald-700" : "text-ink-mute"}`}>
        {ok ? "configured" : "not set"}
      </span>
    </li>
  );
}
