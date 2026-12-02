/**
 * YouTube Data API v3 integration — pull recent Shorts from competitor channels.
 *
 * Setup:
 *   1. Create a project in Google Cloud Console
 *   2. Enable the YouTube Data API v3
 *   3. Create an API key (restrict to YouTube Data API)
 *   4. Set YOUTUBE_API_KEY in .env.local
 *
 * Free tier: 10,000 quota units / day. Each search ~100 units, each video details fetch ~1 unit.
 * Comfortable for daily competitor monitoring of ~20 channels.
 */

const YT_API_BASE = "https://www.googleapis.com/youtube/v3";

export interface YouTubeShort {
  videoId: string;
  channelId: string;
  channelTitle: string;
  title: string;
  description: string;
  publishedAt: string;
  durationSeconds: number;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  url: string;
  thumbnailUrl: string;
}

export function isYouTubeConfigured(): boolean {
  return isConfigured();
}

function isConfigured(): boolean {
  return Boolean(process.env.YOUTUBE_API_KEY);
}

/**
 * Resolve a channel handle (e.g. "@somecreator") to a channel ID.
 */
export async function resolveChannelId(handle: string): Promise<string | null> {
  if (!isConfigured()) return null;
  const key = process.env.YOUTUBE_API_KEY!;
  const clean = handle.startsWith("@") ? handle.slice(1) : handle;

  const url = new URL(`${YT_API_BASE}/channels`);
  url.searchParams.set("part", "id");
  url.searchParams.set("forHandle", clean);
  url.searchParams.set("key", key);

  const resp = await fetch(url.toString());
  if (!resp.ok) return null;
  const data = (await resp.json()) as { items?: Array<{ id: string }> };
  return data.items?.[0]?.id ?? null;
}

/**
 * Fetch the latest N Shorts from a channel.
 * Filters to videos < 60 seconds (Shorts heuristic).
 */
export async function fetchLatestShorts(opts: {
  channelId: string;
  count?: number;
  since?: Date;
}): Promise<YouTubeShort[]> {
  if (!isConfigured()) {
    return mockShorts(opts.channelId, opts.count ?? 5);
  }

  const key = process.env.YOUTUBE_API_KEY!;
  const count = opts.count ?? 10;

  // Step 1: search for recent videos from the channel
  const searchUrl = new URL(`${YT_API_BASE}/search`);
  searchUrl.searchParams.set("part", "id,snippet");
  searchUrl.searchParams.set("channelId", opts.channelId);
  searchUrl.searchParams.set("type", "video");
  searchUrl.searchParams.set("order", "date");
  searchUrl.searchParams.set("maxResults", String(Math.min(count * 3, 50))); // overscan to filter for shorts
  if (opts.since) searchUrl.searchParams.set("publishedAfter", opts.since.toISOString());
  searchUrl.searchParams.set("key", key);

  const searchResp = await fetch(searchUrl.toString());
  if (!searchResp.ok) throw new Error(`YouTube search failed: ${await searchResp.text()}`);
  const searchData = (await searchResp.json()) as {
    items?: Array<{ id: { videoId: string }; snippet: { title: string; channelTitle: string; description: string; publishedAt: string; thumbnails: { high?: { url: string }; default?: { url: string } } } }>;
  };

  const videoIds = (searchData.items ?? []).map((i) => i.id.videoId).filter(Boolean);
  if (videoIds.length === 0) return [];

  // Step 2: fetch video details (duration + stats)
  const detailsUrl = new URL(`${YT_API_BASE}/videos`);
  detailsUrl.searchParams.set("part", "contentDetails,statistics");
  detailsUrl.searchParams.set("id", videoIds.join(","));
  detailsUrl.searchParams.set("key", key);

  const detailsResp = await fetch(detailsUrl.toString());
  if (!detailsResp.ok) throw new Error(`YouTube details failed: ${await detailsResp.text()}`);
  const detailsData = (await detailsResp.json()) as {
    items?: Array<{
      id: string;
      contentDetails: { duration: string };
      statistics: { viewCount?: string; likeCount?: string; commentCount?: string };
    }>;
  };

  // Merge + filter for Shorts (≤ 60s)
  const detailsMap = new Map(detailsData.items?.map((d) => [d.id, d]) ?? []);
  const shorts: YouTubeShort[] = [];

  for (const item of searchData.items ?? []) {
    const details = detailsMap.get(item.id.videoId);
    if (!details) continue;
    const duration = parseIsoDuration(details.contentDetails.duration);
    if (duration > 60) continue;
    shorts.push({
      videoId: item.id.videoId,
      channelId: opts.channelId,
      channelTitle: item.snippet.channelTitle,
      title: item.snippet.title,
      description: item.snippet.description,
      publishedAt: item.snippet.publishedAt,
      durationSeconds: duration,
      viewCount: Number(details.statistics.viewCount ?? 0),
      likeCount: Number(details.statistics.likeCount ?? 0),
      commentCount: Number(details.statistics.commentCount ?? 0),
      url: `https://youtube.com/shorts/${item.id.videoId}`,
      thumbnailUrl: item.snippet.thumbnails.high?.url ?? item.snippet.thumbnails.default?.url ?? "",
    });
    if (shorts.length >= count) break;
  }

  return shorts;
}

function parseIsoDuration(iso: string): number {
  // ISO 8601 duration (PT#H#M#S). Must include the hours group: without it, any
  // video >= 60 min (e.g. "PT1H12M30S") matched only "PT" and returned 0, so the
  // ingester's `durationSeconds >= 120` filter silently dropped every long-form
  // beginner explainer — exactly the high-comment-volume videos we harvest from.
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2] ?? 0);
  const seconds = Number(match[3] ?? 0);
  return hours * 3600 + minutes * 60 + seconds;
}

/**
 * Search YouTube for the channel's niche (research.youtube.trending_queries), sorted by
 * viewCount in the last N days. Not tied to specific creators.
 *
 * Each query uses ~100 quota units. 14 queries on a daily run is ~1400/day.
 * Comfortably within the 10k/day free tier.
 */
const channelTrendingQueries = (): string[] => loadChannel().research.youtube.trending_queries;

/**
 * Beginner / "I feel lost" queries, used to find the RIGHT videos to harvest
 * comments from: real viewer worries in their own words. Configured in
 * bible/channel.md → research.youtube.beginner_queries.
 */
export const beginnerQueries = (): string[] => loadChannel().research.youtube.beginner_queries;

/**
 * Minimum view count for a video to count as a real "trending" demand signal.
 * Below this, a video is noise — the top result for a niche keyword can have a
 * few hundred views, which says nothing about audience demand. We drop those so
 * they never get surfaced to the Researcher as evidence a topic "works".
 */
export const MIN_TRENDING_VIEWS = 5000;

export async function fetchTrendingFinanceVideos(
  opts: { daysBack?: number; count?: number; minViews?: number; queries?: string[]; order?: "viewCount" | "relevance" | "date" } = {},
): Promise<YouTubeShort[]> {
  if (!isConfigured()) return mockTrending(opts.count ?? 30);
  const key = process.env.YOUTUBE_API_KEY!;
  const daysBack = opts.daysBack ?? 7;
  const minViews = opts.minViews ?? MIN_TRENDING_VIEWS;
  const queries = opts.queries ?? channelTrendingQueries();
  const order = opts.order ?? "viewCount";
  const maxPerQuery = 5;
  const publishedAfter = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000).toISOString();

  const all: YouTubeShort[] = [];
  for (const q of queries) {
    const url = new URL(`${YT_API_BASE}/search`);
    url.searchParams.set("part", "id,snippet");
    url.searchParams.set("q", q);
    url.searchParams.set("type", "video");
    url.searchParams.set("regionCode", loadChannel().geo);
    url.searchParams.set("relevanceLanguage", "en");
    url.searchParams.set("order", order);
    url.searchParams.set("publishedAfter", publishedAfter);
    url.searchParams.set("maxResults", String(maxPerQuery));
    url.searchParams.set("key", key);
    try {
      const resp = await fetch(url.toString());
      if (!resp.ok) {
        console.warn(`[yt-trending] search failed for "${q}": HTTP ${resp.status}`);
        continue;
      }
      const data = (await resp.json()) as {
        items?: Array<{
          id: { videoId: string };
          snippet: {
            title: string;
            channelTitle: string;
            channelId: string;
            description: string;
            publishedAt: string;
            thumbnails: { high?: { url: string }; default?: { url: string } };
          };
        }>;
      };

      const videoIds = (data.items ?? []).map((i) => i.id.videoId).filter(Boolean);
      if (videoIds.length === 0) continue;

      // Stats fetch
      const detailsUrl = new URL(`${YT_API_BASE}/videos`);
      detailsUrl.searchParams.set("part", "contentDetails,statistics");
      detailsUrl.searchParams.set("id", videoIds.join(","));
      detailsUrl.searchParams.set("key", key);
      const detailsResp = await fetch(detailsUrl.toString());
      const detailsData = (await detailsResp.json()) as {
        items?: Array<{
          id: string;
          contentDetails: { duration: string };
          statistics: { viewCount?: string; likeCount?: string; commentCount?: string };
        }>;
      };
      const statsMap = new Map(detailsData.items?.map((d) => [d.id, d]) ?? []);

      for (const item of data.items ?? []) {
        const stats = statsMap.get(item.id.videoId);
        if (!stats) continue;
        all.push({
          videoId: item.id.videoId,
          channelId: item.snippet.channelId,
          channelTitle: item.snippet.channelTitle,
          title: item.snippet.title,
          description: item.snippet.description,
          publishedAt: item.snippet.publishedAt,
          durationSeconds: parseIsoDuration(stats.contentDetails.duration),
          viewCount: Number(stats.statistics.viewCount ?? 0),
          likeCount: Number(stats.statistics.likeCount ?? 0),
          commentCount: Number(stats.statistics.commentCount ?? 0),
          url: `https://youtube.com/watch?v=${item.id.videoId}`,
          thumbnailUrl: item.snippet.thumbnails.high?.url ?? item.snippet.thumbnails.default?.url ?? "",
        });
      }
      // Small delay between queries
      await new Promise((r) => setTimeout(r, 200));
    } catch (err) {
      console.warn(`[yt-trending] "${q}" failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  // Dedupe by videoId (a video might show up under multiple queries) and drop
  // low-view noise — a niche keyword's "top" result can have a few hundred views,
  // which is not a demand signal.
  const seen = new Set<string>();
  const dedup = all.filter((v) => {
    if (v.viewCount < minViews) return false;
    if (seen.has(v.videoId)) return false;
    seen.add(v.videoId);
    return true;
  });

  return dedup.sort((a, b) => b.viewCount - a.viewCount).slice(0, opts.count ?? 50);
}

// ---------- YouTube comments (real viewer worries, the Reddit replacement) ----------

export interface YouTubeComment {
  commentId: string;
  videoId: string;
  videoTitle: string;
  text: string;
  likeCount: number;
  replyCount: number;
  publishedAt: string;
  url: string;
}

/** Worth surfacing as a worry: a real personal money question, not spam/praise/meta/regional noise. */
function looksLikeWorry(text: string): boolean {
  const t = text.trim();
  if (t.length < 25 || t.length > 320) return false;
  // English/Hinglish only (our channel) — drop comments that are mostly non-Latin script
  // (Malayalam/Tamil/Telugu/Devanagari etc.), which are off-channel.
  const letters = t.replace(/[^A-Za-zऀ-࿿]/g, "");
  const ascii = t.replace(/[^A-Za-z]/g, "");
  if (letters.length > 0 && ascii.length / letters.length < 0.7) return false;
  // Promo / spam / scam (rampant on finance videos).
  if (/(https?:\/\/|t\.me\/|wa\.me|whatsapp|telegram|join (my|the)|dm me|guaranteed|assured return|sure shot|profit|sniper|signal|mentor|@[a-z0-9_]+)/i.test(t)) return false;
  // Praise / meta-about-the-video / logistics — not a money worry.
  if (/^(nice|great|thanks|thank you|super|🔥|love|awesome|good (video|one|content)|wow|amazing|best|helpful|excellent|mast|bahut accha|deserve)/i.test(t)) return false;
  if (/(link please|name of (the )?(host|song|bgm|video|book)|next (class|video|topic|part)|live class|subscribe|feels like (it'?s )?(ai|chatgpt)|written by ai|look(s)? the same|vote for me|deserve\b.*sub|podcast link|which (app|software))/i.test(t)) return false;
  // Must read like a personal worry / situation question.
  const hasQuestion = t.includes("?");
  const worryWords = /\b(should i|how (do|can|should) i|how to (start|invest|save|begin|manage|plan|build)|what (if|should) i|is (it|this) (okay|ok|fine|safe|good|bad|right|worth|enough)|can i|am i|i (don'?t|dont|can'?t) (know|understand|figure)|confused|worried|stuck|lost|no idea|where (do|should|to)|which is better|or should|i feel|i have (no|only|just)|i'?m \d+|at \d+ (i|years))\b/i;
  return hasQuestion || worryWords.test(t);
}

/**
 * Pull top comments from a set of (trending) finance videos. These are the real,
 * mass-audience worries we lost when Reddit scraping died. Official API, no blocking.
 * commentThreads.list = 1 quota unit per video — trivial.
 */
export async function fetchFinanceVideoComments(
  videos: Array<{ videoId: string; title: string }>,
  opts: { perVideo?: number; max?: number; order?: "relevance" | "time"; maxPages?: number } = {},
): Promise<YouTubeComment[]> {
  if (!isConfigured()) return [];
  const key = process.env.YOUTUBE_API_KEY!;
  const perVideo = opts.perVideo ?? 40;
  const max = opts.max ?? 250;
  // "relevance" = the best-liked worries (stable day to day). "time" = the freshly
  // posted worries — this is the ROTATION that lets the pool grow each run instead
  // of re-collecting the same top comments (why it was stuck at ~46).
  const order = opts.order ?? "relevance";
  const maxPages = opts.maxPages ?? 3;

  const out: YouTubeComment[] = [];
  for (const v of videos) {
    if (out.length >= max) break;
    let collected = 0;
    let pageToken: string | undefined;
    for (let page = 0; page < maxPages && collected < perVideo && out.length < max; page++) {
      const url = new URL(`${YT_API_BASE}/commentThreads`);
      url.searchParams.set("part", "snippet");
      url.searchParams.set("videoId", v.videoId);
      url.searchParams.set("order", order);
      url.searchParams.set("maxResults", "100"); // API page max; looksLikeWorry filters down
      url.searchParams.set("textFormat", "plainText");
      url.searchParams.set("key", key);
      if (pageToken) url.searchParams.set("pageToken", pageToken);
      try {
        const resp = await fetch(url.toString());
        if (!resp.ok) break; // 403 = comments disabled on this video; move on
        const data = (await resp.json()) as {
          nextPageToken?: string;
          items?: Array<{
            snippet: {
              topLevelComment: { id: string; snippet: { textDisplay: string; likeCount: number; publishedAt: string } };
              totalReplyCount: number;
            };
          }>;
        };
        for (const item of data.items ?? []) {
          if (collected >= perVideo || out.length >= max) break;
          const c = item.snippet.topLevelComment.snippet;
          if (!looksLikeWorry(c.textDisplay)) continue;
          out.push({
            commentId: item.snippet.topLevelComment.id,
            videoId: v.videoId,
            videoTitle: v.title,
            text: c.textDisplay.trim().replace(/\s+/g, " "),
            likeCount: c.likeCount ?? 0,
            replyCount: item.snippet.totalReplyCount ?? 0,
            publishedAt: c.publishedAt,
            url: `https://youtube.com/watch?v=${v.videoId}&lc=${item.snippet.topLevelComment.id}`,
          });
          collected++;
        }
        pageToken = data.nextPageToken;
        if (!pageToken) break; // no more pages for this video
        await new Promise((r) => setTimeout(r, 120));
      } catch {
        break; // network hiccup on this video — move to the next
      }
    }
  }
  // Most-liked worries first.
  return out.sort((a, b) => b.likeCount - a.likeCount).slice(0, max);
}

import { loadChannel } from "@/config/channel";
import type { ResearchSignalInput } from "@/lib/persistence/research-signals";

export function youtubeCommentToSignal(c: YouTubeComment): ResearchSignalInput {
  return {
    source: "youtube-comments",
    sourceUrl: c.url,
    title: c.text,
    summary: `Comment on: ${c.videoTitle}`,
    publishedAt: new Date(c.publishedAt),
    score: Math.min(1, c.likeCount / 200),
    rawPayload: {
      likeCount: c.likeCount,
      replyCount: c.replyCount,
      videoTitle: c.videoTitle,
    },
  };
}

export function youtubeVideoToSignal(v: YouTubeShort): ResearchSignalInput {
  return {
    source: "youtube-finance-trending",
    sourceUrl: v.url,
    title: v.title,
    summary: v.description.slice(0, 300),
    publishedAt: new Date(v.publishedAt),
    score: Math.min(1, v.viewCount / 500_000),
    rawPayload: {
      channelTitle: v.channelTitle,
      viewCount: v.viewCount,
      likeCount: v.likeCount,
      durationSeconds: v.durationSeconds,
    },
  };
}

function mockTrending(count: number): YouTubeShort[] {
  return Array.from({ length: count }, (_, i) => ({
    videoId: `mock_trending_${i}`,
    channelId: "mock_channel",
    channelTitle: "Mock Creator",
    title: `Mock Trending Video ${i}: SIP returns 2026`,
    description: "Mock trending — set YOUTUBE_API_KEY for real",
    publishedAt: new Date(Date.now() - i * 86400000).toISOString(),
    durationSeconds: 60 + i * 5,
    viewCount: Math.floor(Math.random() * 100000),
    likeCount: Math.floor(Math.random() * 2000),
    commentCount: Math.floor(Math.random() * 200),
    url: `https://youtube.com/watch?v=mock_trending_${i}`,
    thumbnailUrl: "",
  }));
}

function mockShorts(channelId: string, count: number): YouTubeShort[] {
  return Array.from({ length: count }, (_, i) => ({
    videoId: `mock_${channelId}_${i}`,
    channelId,
    channelTitle: "MockCreator",
    title: `Mock Short ${i + 1}: SIP returns explained in 60s`,
    description: "Mock description — replace by setting YOUTUBE_API_KEY",
    publishedAt: new Date(Date.now() - i * 86400000).toISOString(),
    durationSeconds: 45 + i * 3,
    viewCount: Math.floor(Math.random() * 200000),
    likeCount: Math.floor(Math.random() * 5000),
    commentCount: Math.floor(Math.random() * 300),
    url: `https://youtube.com/shorts/mock_${channelId}_${i}`,
    thumbnailUrl: "",
  }));
}
