/**
 * Competitor monitor — runs on a schedule (Vercel cron / Railway worker).
 *
 * For each creator in our watchlist:
 *   1. Pull latest Shorts from YouTube (Instagram scraping is deferred — out of scope for now)
 *   2. Identify breakout posts (above their channel median)
 *   3. Persist to disk + feed into Researcher's context next run
 *
 * Setup needed for real data:
 *   - YOUTUBE_API_KEY → reads YouTube Shorts
 * Without the env var: monitor returns mocked data so the rest of the pipeline runs.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { loadChannel } from "@/config/channel";

import { fetchLatestShorts, resolveChannelId, type YouTubeShort } from "@/integrations/youtube";

export interface WatchlistEntry {
  name: string; // display name
  ytHandle?: string; // e.g. "@somecreator"
  notes?: string;
}

/**
 * Watchlist comes from bible/channel.md → research.competitors:
 *   competitors:
 *     - { name: "Some Creator", ytHandle: "@somecreator", notes: "why we watch them" }
 * Empty by default. Only public YouTube data is read (YouTube Data API).
 */
export function defaultWatchlist(): WatchlistEntry[] {
  return loadChannel().research.competitors;
}

export interface CompetitorPost {
  source: "youtube";
  creator: string;
  url: string;
  title: string;
  caption: string;
  publishedAt: string;
  views?: number;
  likes?: number;
  comments?: number;
  isBreakout: boolean; // > 1.5x channel median
}

export interface MonitorReport {
  runAt: string;
  totalPostsScanned: number;
  breakouts: CompetitorPost[];
  byCreator: Record<string, { scanned: number; breakouts: number }>;
}

function median(nums: number[]): number {
  if (nums.length === 0) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function ytToPost(s: YouTubeShort, creatorName: string, channelMedian: number): CompetitorPost {
  return {
    source: "youtube",
    creator: creatorName,
    url: s.url,
    title: s.title,
    caption: s.description,
    publishedAt: s.publishedAt,
    views: s.viewCount,
    likes: s.likeCount,
    comments: s.commentCount,
    isBreakout: channelMedian > 0 && s.viewCount > channelMedian * 1.5,
  };
}

export async function runCompetitorMonitor(watchlist: WatchlistEntry[] = defaultWatchlist()): Promise<MonitorReport> {
  const allPosts: CompetitorPost[] = [];
  const byCreator: Record<string, { scanned: number; breakouts: number }> = {};

  for (const entry of watchlist) {
    const creatorName = entry.name;
    byCreator[creatorName] = { scanned: 0, breakouts: 0 };

    if (entry.ytHandle) {
      try {
        const channelId = await resolveChannelId(entry.ytHandle);
        if (channelId) {
          const shorts = await fetchLatestShorts({ channelId, count: 10 });
          const channelMedian = median(shorts.map((s) => s.viewCount));
          for (const s of shorts) {
            const post = ytToPost(s, creatorName, channelMedian);
            allPosts.push(post);
            byCreator[creatorName].scanned++;
            if (post.isBreakout) byCreator[creatorName].breakouts++;
          }
        }
      } catch (err) {
        console.warn(`YouTube scan failed for ${creatorName}: ${err}`);
      }
    }
  }

  const breakouts = allPosts.filter((p) => p.isBreakout).sort((a, b) => (b.views ?? 0) - (a.views ?? 0));

  const report: MonitorReport = {
    runAt: new Date().toISOString(),
    totalPostsScanned: allPosts.length,
    breakouts,
    byCreator,
  };

  const dir = join(process.cwd(), "generated", "competitor-monitor");
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  const ts = new Date().toISOString().replace(/[:.]/g, "-");
  writeFileSync(join(dir, `${ts}.json`), JSON.stringify(report, null, 2));
  writeFileSync(join(dir, "latest.json"), JSON.stringify(report, null, 2));

  return report;
}

export function loadLatestReport(): MonitorReport | null {
  const latest = join(process.cwd(), "generated", "competitor-monitor", "latest.json");
  if (!existsSync(latest)) return null;
  try {
    return JSON.parse(readFileSync(latest, "utf-8")) as MonitorReport;
  } catch {
    return null;
  }
}

export function formatReportForResearcher(report: MonitorReport, max = 10): string {
  const top = report.breakouts.slice(0, max);
  if (top.length === 0) return "(no breakout competitor posts in the latest scan)";

  return [
    `Competitor breakout posts (scanned ${report.totalPostsScanned} posts, ${report.breakouts.length} breakouts):`,
    "",
    ...top.map((p, i) => {
      const stats = [
        p.views ? `${(p.views / 1000).toFixed(1)}k views` : null,
        p.likes ? `${(p.likes / 1000).toFixed(1)}k likes` : null,
      ]
        .filter(Boolean)
        .join(" · ");
      return `${i + 1}. ${p.creator} [${p.source}] — "${p.title}"\n   ${stats}\n   ${p.url}`;
    }),
  ].join("\n");
}
