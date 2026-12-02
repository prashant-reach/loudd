/**
 * Research Ingester — runs on a cron, scrapes signals into the DB for the Researcher.
 *
 * Sources (all work from Vercel, no IP blocking):
 *   - RSS news (ET, LiveMint, Inc42, YourStory)
 *   - Google Trends (rising finance queries)
 *   - YouTube trending for the channel niche (research.youtube.trending_queries)
 *   - YouTube comments on BEGINNER / "feeling lost" finance videos — our real human-worry
 *     source (beginner queries surface real viewer worries, not expert chatter). This replaced
 *     Reddit, which now 403s all unauthenticated scraping.
 *
 * Reddit and the Instagram competitor monitor are intentionally OFF (Reddit is blocked;
 * competitor intel comes through YouTube trending only).
 *
 * Runs daily; idempotent (saveSignals de-dupes by sourceUrl).
 */

import {
  fetchDailyTrends,
  fetchRelatedFinanceQueries,
  filterFinanceRelevant,
  trendingToSignal,
} from "@/integrations/google-trends";
import { fetchAllFeeds, rssItemToSignal } from "@/integrations/rss";
import { fetchAllSubreddits, isRedditConfigured, redditPostToSignal } from "@/integrations/reddit";
import {
  beginnerQueries,
  fetchFinanceVideoComments,
  fetchTrendingFinanceVideos,
  isYouTubeConfigured,
  youtubeCommentToSignal,
  youtubeVideoToSignal,
} from "@/integrations/youtube";
import { saveSignals } from "@/lib/persistence/research-signals";

export interface IngestReport {
  rssFetched: number;
  rssSaved: number;
  trendsFetched: number;
  trendsSaved: number;
  youtubeTrendingFetched: number;
  youtubeTrendingSaved: number;
  youtubeCommentsFetched: number;
  youtubeCommentsSaved: number;
  redditFetched: number;
  redditSaved: number;
  startedAt: string;
  completedAt: string;
}

export async function ingestAll(): Promise<IngestReport> {
  const startedAt = new Date().toISOString();

  const [rssItems, dailyTrends, relatedQueries, youtubeTrending, beginnerVideos, redditPosts] = await Promise.all([
    fetchAllFeeds().catch((err) => {
      console.warn("[ingester] RSS failed:", err);
      return [];
    }),
    fetchDailyTrends().catch((err) => {
      console.warn("[ingester] Google Trends daily failed:", err);
      return [];
    }),
    fetchRelatedFinanceQueries().catch((err) => {
      console.warn("[ingester] Google Trends related failed:", err);
      return [];
    }),
    // Without YOUTUBE_API_KEY the integration returns mock videos (handy for the UI),
    // which must never be stored as real research signals.
    (isYouTubeConfigured() ? fetchTrendingFinanceVideos({ daysBack: 7, count: 60 }) : Promise.resolve([])).catch((err) => {
      console.warn("[ingester] YouTube finance trending fetch failed:", err);
      return [];
    }),
    // Beginner / "feeling lost" videos — established help content (relevance order, higher
    // view floor, wider window). We harvest their COMMENTS (not the videos) as the human-worry
    // signal. Shorts are filtered out below (their comments are emoji/spam, not real worries).
    (isYouTubeConfigured()
      ? fetchTrendingFinanceVideos({ queries: beginnerQueries(), order: "relevance", daysBack: 365, count: 40, minViews: 10000 })
      : Promise.resolve([])
    ).catch((err) => {
      console.warn("[ingester] beginner video fetch failed:", err);
      return [];
    }),
    // Reddit — the channel's subreddits via the official OAuth API. What's actually
    // resonating (upvotes/comments) + real money questions in people's own words.
    // No-ops to [] unless REDDIT_CLIENT_ID/SECRET are set.
    fetchAllSubreddits().catch((err) => {
      console.warn("[ingester] Reddit fetch failed:", err);
      return [];
    }),
  ]);

  // Harvest worries only from LONG-FORM beginner videos (>= 2 min) — those have real
  // comment discussions. Comments need video IDs, so this runs after the fetch resolves.
  const commentVideos = beginnerVideos.filter((v) => v.durationSeconds >= 120).slice(0, 25);
  const commentVideoRefs = commentVideos.map((v) => ({ videoId: v.videoId, title: v.title }));
  // TWO passes so the comment pool actually GROWS each day instead of re-collecting
  // the same ~46 top comments: "relevance" gets the best-liked worries, "time" gets
  // the freshly posted ones (the rotation that was missing). commentThreads.list is
  // 1 quota unit per page, so this is cheap. Merge + de-dupe by comment id (freshest
  // first); saveSignals then de-dupes across runs by URL, so only NEW worries persist.
  const [freshComments, topComments] = await Promise.all([
    fetchFinanceVideoComments(commentVideoRefs, { perVideo: 60, max: 300, order: "time", maxPages: 3 }).catch((err) => {
      console.warn("[ingester] YouTube comments (time) fetch failed:", err);
      return [];
    }),
    fetchFinanceVideoComments(commentVideoRefs, { perVideo: 40, max: 200, order: "relevance", maxPages: 2 }).catch((err) => {
      console.warn("[ingester] YouTube comments (relevance) fetch failed:", err);
      return [];
    }),
  ]);
  const seenCommentIds = new Set<string>();
  const ytComments = [...freshComments, ...topComments].filter((c) => {
    if (seenCommentIds.has(c.commentId)) return false;
    seenCommentIds.add(c.commentId);
    return true;
  });

  const rssSignals = rssItems.map(rssItemToSignal);
  const relevantDaily = filterFinanceRelevant(dailyTrends);
  const trendSignals = [...relevantDaily, ...relatedQueries].map(trendingToSignal);
  const ytSignals = youtubeTrending.map(youtubeVideoToSignal);
  const ytCommentSignals = ytComments.map(youtubeCommentToSignal);
  const redditSignals = redditPosts.map(redditPostToSignal);

  const rssSaved = await saveSignals(rssSignals).catch(() => 0);
  const trendsSaved = await saveSignals(trendSignals).catch(() => 0);
  const youtubeTrendingSaved = await saveSignals(ytSignals).catch(() => 0);
  const youtubeCommentsSaved = await saveSignals(ytCommentSignals).catch(() => 0);
  const redditSaved = await saveSignals(redditSignals).catch(() => 0);
  if (!isRedditConfigured()) {
    console.warn("[ingester] Reddit skipped — set REDDIT_CLIENT_ID + REDDIT_CLIENT_SECRET to enable.");
  }

  return {
    rssFetched: rssItems.length,
    rssSaved,
    trendsFetched: trendSignals.length,
    trendsSaved,
    youtubeTrendingFetched: ytSignals.length,
    youtubeTrendingSaved,
    youtubeCommentsFetched: ytCommentSignals.length,
    youtubeCommentsSaved,
    redditFetched: redditSignals.length,
    redditSaved,
    startedAt,
    completedAt: new Date().toISOString(),
  };
}
