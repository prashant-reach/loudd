/**
 * Google Trends scraping — uses unofficial Google endpoint via `google-trends-api`.
 * No API key needed; can rate-limit. Fall back gracefully if Google rejects.
 *
 * Two methods used:
 *   1. dailyTrends(geo) — what's trending in the channel's country right now
 *   2. relatedQueries({ keyword, geo }) — what people search around each channel keyword
 * geo and keywords come from bible/channel.md.
 */

import googleTrends from "google-trends-api";

import { loadChannel } from "@/config/channel";
import type { ResearchSignalInput } from "@/lib/persistence/research-signals";

/** Seed keywords come from bible/channel.md → research.trends_keywords. */
const channelKeywords = (): string[] => loadChannel().research.trends_keywords;
const channelGeo = (): string => loadChannel().geo;

export interface TrendingTopic {
  title: string;
  trafficLabel?: string; // e.g. "500K+" search volume
  trafficValue?: number;
  articles?: Array<{ title: string; url: string; source: string }>;
  source: string;
}

interface GoogleTrendsDailyTrendingTopic {
  title?: { query?: string };
  formattedTraffic?: string;
  articles?: Array<{
    title?: string;
    url?: string;
    source?: string;
  }>;
}

interface GoogleTrendsDailyResponse {
  default?: {
    trendingSearchesDays?: Array<{
      trendingSearches?: GoogleTrendsDailyTrendingTopic[];
    }>;
  };
}

interface GoogleTrendsRelatedQueryItem {
  query: string;
  value: number;
  link?: string;
}

interface GoogleTrendsRelatedResponse {
  default?: {
    rankedList?: Array<{
      rankedKeyword?: GoogleTrendsRelatedQueryItem[];
    }>;
  };
}

function parseTrafficValue(label?: string): number | undefined {
  if (!label) return undefined;
  const m = label.match(/(\d+(?:\.\d+)?)\s*([KMB]?)/i);
  if (!m) return undefined;
  const n = parseFloat(m[1]);
  const mult = m[2]?.toUpperCase();
  if (mult === "K") return Math.round(n * 1_000);
  if (mult === "M") return Math.round(n * 1_000_000);
  if (mult === "B") return Math.round(n * 1_000_000_000);
  return Math.round(n);
}

/**
 * Fetch the channel country's currently-trending search terms across all categories.
 * We pull all then filter to finance-relevant later.
 */
export async function fetchDailyTrends(): Promise<TrendingTopic[]> {
  try {
    const raw = await googleTrends.dailyTrends({ geo: channelGeo() });
    const parsed = JSON.parse(raw) as GoogleTrendsDailyResponse;
    const days = parsed.default?.trendingSearchesDays ?? [];
    const out: TrendingTopic[] = [];
    for (const day of days) {
      for (const t of day.trendingSearches ?? []) {
        const title = t.title?.query;
        if (!title) continue;
        out.push({
          title,
          trafficLabel: t.formattedTraffic,
          trafficValue: parseTrafficValue(t.formattedTraffic),
          articles: t.articles?.map((a) => ({
            title: a.title ?? "",
            url: a.url ?? "",
            source: a.source ?? "",
          })) ?? [],
          source: "google-trends-daily",
        });
      }
    }
    return out;
  } catch (err) {
    console.warn("[google-trends] daily trends fetch failed:", err instanceof Error ? err.message : err);
    return [];
  }
}

/**
 * For each channel keyword, fetch what people in the channel's country search alongside it.
 * Filters to rising queries (the leading edge of attention).
 */
export async function fetchRelatedFinanceQueries(keywords = channelKeywords()): Promise<TrendingTopic[]> {
  const out: TrendingTopic[] = [];

  for (const keyword of keywords) {
    try {
      const raw = await googleTrends.relatedQueries({
        keyword,
        geo: channelGeo(),
        startTime: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // last 7 days
      });
      const parsed = JSON.parse(raw) as GoogleTrendsRelatedResponse;
      const rising = parsed.default?.rankedList?.[1]?.rankedKeyword ?? []; // index 1 = rising
      for (const r of rising.slice(0, 5)) {
        out.push({
          title: `${keyword}: ${r.query}`,
          trafficValue: r.value,
          source: "google-trends-related",
        });
      }
      // Small delay to avoid hammering
      await new Promise((res) => setTimeout(res, 400));
    } catch (err) {
      // Quietly skip — Google Trends often rate-limits
    }
  }

  return out;
}

/**
 * Filter daily trends to ones relevant to the channel's niche via keyword match in
 * title/articles (research.relevance_keywords + research.trends_keywords).
 */
export function filterFinanceRelevant(topics: TrendingTopic[]): TrendingTopic[] {
  const ch = loadChannel();
  const financeWords = [...ch.research.relevance_keywords, ...ch.research.trends_keywords].map((w) =>
    w.toLowerCase(),
  );
  if (financeWords.length === 0) return topics;
  return topics.filter((t) => {
    const text = `${t.title} ${(t.articles ?? []).map((a) => a.title).join(" ")}`.toLowerCase();
    return financeWords.some((w) => text.includes(w));
  });
}

export function trendingToSignal(t: TrendingTopic): ResearchSignalInput {
  return {
    source: t.source,
    sourceUrl: t.articles?.[0]?.url,
    title: t.title,
    summary: t.articles?.[0]?.title,
    score: t.trafficValue ? Math.min(1, t.trafficValue / 1_000_000) : undefined,
    rawPayload: {
      trafficLabel: t.trafficLabel,
      trafficValue: t.trafficValue,
      articles: t.articles,
    },
  };
}
