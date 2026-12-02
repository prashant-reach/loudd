/**
 * RSS news feed scraping. Feeds are configured per channel in bible/channel.md.
 *
 * No API keys needed. Each source is a public RSS feed.
 * The Researcher uses these as context for daily topic generation.
 */

import Parser from "rss-parser";

import { loadChannel } from "@/config/channel";
import type { ResearchSignalInput } from "@/lib/persistence/research-signals";

const parser = new Parser({
  timeout: 15000,
  headers: { "User-Agent": "loudd-research/1.0 (+https://github.com/prashant-reach/loudd)" },
});

export interface RssFeed {
  source: string; // identifier saved on the signal
  url: string;
  label: string; // human-readable
}

/** Feeds come from bible/channel.md → research.rss ({ name, url }). */
export function channelFeeds(): RssFeed[] {
  return loadChannel().research.rss.map((f) => ({
    source: f.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
    url: f.url,
    label: f.name,
  }));
}

export interface RssItem {
  title: string;
  url?: string;
  publishedAt?: Date;
  snippet?: string;
  source: string;
  sourceLabel: string;
}

export async function fetchFeed(feed: RssFeed): Promise<RssItem[]> {
  try {
    const parsed = await parser.parseURL(feed.url);
    return (parsed.items ?? []).map((item) => ({
      title: item.title?.trim() ?? "(no title)",
      url: item.link,
      publishedAt: item.isoDate ? new Date(item.isoDate) : item.pubDate ? new Date(item.pubDate) : undefined,
      snippet: (item.contentSnippet ?? item.summary ?? "").slice(0, 500),
      source: feed.source,
      sourceLabel: feed.label,
    }));
  } catch (err) {
    console.warn(`[rss] ${feed.source} fetch failed: ${err instanceof Error ? err.message : String(err)}`);
    return [];
  }
}

export async function fetchAllFeeds(feeds: RssFeed[] = channelFeeds()): Promise<RssItem[]> {
  const all = await Promise.all(feeds.map((f) => fetchFeed(f)));
  return all.flat().sort((a, b) => {
    const ta = a.publishedAt?.getTime() ?? 0;
    const tb = b.publishedAt?.getTime() ?? 0;
    return tb - ta;
  });
}

export function rssItemToSignal(item: RssItem): ResearchSignalInput {
  return {
    source: item.source,
    sourceUrl: item.url,
    title: item.title,
    summary: item.snippet,
    publishedAt: item.publishedAt,
    rawPayload: { sourceLabel: item.sourceLabel },
  };
}
