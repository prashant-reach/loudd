/**
 * Reddit via the OFFICIAL OAuth API (oauth.reddit.com).
 *
 * The old unauthenticated www.reddit.com/*.json path now 403s from datacenter IPs
 * (Vercel), which is why Reddit had been switched off. The sanctioned fix is an
 * app-only OAuth token (client_credentials): free, read-only, works server-side.
 *
 * Activate by setting REDDIT_CLIENT_ID + REDDIT_CLIENT_SECRET (create a "script"
 * app at https://www.reddit.com/prefs/apps). Without them, every call no-ops and
 * returns [] — the rest of the pipeline is unaffected.
 */

import { loadChannel, type SubredditSpec } from "@/config/channel";
import type { ResearchSignalInput } from "@/lib/persistence/research-signals";

// Reddit requires a unique, descriptive User-Agent or it rate-limits/blocks hard.
const REDDIT_UA = process.env.REDDIT_USER_AGENT || "web:loudd:v1.0 (by /u/your_username)";

export function isRedditConfigured(): boolean {
  return Boolean(process.env.REDDIT_CLIENT_ID && process.env.REDDIT_CLIENT_SECRET);
}

// App-only bearer token, cached in-module until shortly before expiry.
let _token: { value: string; expiresAt: number } | null = null;
async function getAppToken(): Promise<string | null> {
  if (!isRedditConfigured()) return null;
  if (_token && Date.now() < _token.expiresAt) return _token.value;
  const basic = Buffer.from(`${process.env.REDDIT_CLIENT_ID}:${process.env.REDDIT_CLIENT_SECRET}`).toString("base64");
  try {
    const resp = await fetch("https://www.reddit.com/api/v1/access_token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${basic}`,
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": REDDIT_UA,
      },
      body: "grant_type=client_credentials",
    });
    if (!resp.ok) {
      console.warn(`[reddit] token fetch failed: HTTP ${resp.status}`);
      return null;
    }
    const data = (await resp.json()) as { access_token?: string; expires_in?: number };
    if (!data.access_token) return null;
    // Refresh 60s early to avoid using a token that expires mid-flight.
    _token = { value: data.access_token, expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000 - 60_000 };
    return _token.value;
  } catch (err) {
    console.warn(`[reddit] token fetch error: ${err instanceof Error ? err.message : String(err)}`);
    return null;
  }
}

export type { SubredditSpec };

/** Subreddits come from bible/channel.md → research.reddit.subreddits. */
export function channelSubreddits(): SubredditSpec[] {
  return loadChannel().research.reddit.subreddits;
}

export interface RedditPost {
  id: string;
  subreddit: string;
  title: string;
  url: string;
  selftext: string;
  score: number;
  numComments: number;
  upvoteRatio: number;
  publishedAt: Date;
  isPinned: boolean;
  isSelfPost: boolean;
}

interface RedditApiPost {
  data: {
    id: string;
    subreddit: string;
    title: string;
    permalink: string;
    selftext: string;
    score: number;
    num_comments: number;
    upvote_ratio: number;
    created_utc: number;
    stickied: boolean;
    is_self: boolean;
  };
}

async function fetchSubreddit(spec: SubredditSpec): Promise<RedditPost[]> {
  const token = await getAppToken();
  if (!token) return []; // not configured, or token fetch failed
  const limit = spec.limit ?? 25;
  const sort = spec.sort;
  // oauth.reddit.com mirrors the public listing endpoints but requires the bearer token.
  let url = `https://oauth.reddit.com/r/${spec.name}/${sort}?limit=${limit}&raw_json=1`;
  if (sort === "top" && spec.timeFilter) {
    url += `&t=${spec.timeFilter}`;
  }

  try {
    const resp = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        "User-Agent": REDDIT_UA,
      },
    });
    if (!resp.ok) {
      console.warn(`[reddit] r/${spec.name} fetch failed: HTTP ${resp.status}`);
      return [];
    }
    const data = (await resp.json()) as { data?: { children?: RedditApiPost[] } };
    return (data.data?.children ?? [])
      .filter((c) => !c.data.stickied) // skip pinned posts
      .map((c) => ({
        id: c.data.id,
        subreddit: c.data.subreddit,
        title: c.data.title,
        url: `https://www.reddit.com${c.data.permalink}`,
        selftext: c.data.selftext.slice(0, 500),
        score: c.data.score,
        numComments: c.data.num_comments,
        upvoteRatio: c.data.upvote_ratio,
        publishedAt: new Date(c.data.created_utc * 1000),
        isPinned: c.data.stickied,
        isSelfPost: c.data.is_self,
      }));
  } catch (err) {
    console.warn(`[reddit] r/${spec.name} fetch failed: ${err instanceof Error ? err.message : String(err)}`);
    return [];
  }
}

export async function fetchAllSubreddits(specs: SubredditSpec[] = channelSubreddits()): Promise<RedditPost[]> {
  if (!isRedditConfigured()) return []; // no creds → skip cleanly
  // Sequential — Reddit rate-limits by token; keep it gentle.
  const out: RedditPost[] = [];
  for (const spec of specs) {
    const posts = await fetchSubreddit(spec);
    out.push(...posts);
    // Small delay between requests
    await new Promise((res) => setTimeout(res, 300));
  }
  return out.sort((a, b) => b.score - a.score);
}

/**
 * Rough relevance scoring for a Reddit post — bias toward high-engagement posts
 * that mention finance/money/tax terms.
 */
function scoreRedditPost(p: RedditPost): number {
  const engagement = Math.min(p.score / 200, 1.0); // 200 upvotes ≈ 1.0
  const commentBoost = Math.min(p.numComments / 100, 0.3);
  const ratioBoost = Math.max(0, (p.upvoteRatio - 0.5)) * 0.3;
  const text = `${p.title} ${p.selftext}`.toLowerCase();
  const financeWords = ["sip", "elss", "ulip", "tax", "rbi", "epf", "ppf", "nps", "gst", "ipo", "mutual fund", "salary", "esop", "stock", "fd", "loan", "credit card", "insurance", "demat"];
  const matches = financeWords.filter((w) => text.includes(w)).length;
  const topicBoost = Math.min(matches * 0.1, 0.4);
  return Math.min(1, engagement + commentBoost + ratioBoost + topicBoost);
}

export function redditPostToSignal(post: RedditPost): ResearchSignalInput {
  return {
    source: `reddit-r/${post.subreddit}`,
    sourceUrl: post.url,
    title: post.title,
    summary: post.selftext.slice(0, 300),
    publishedAt: post.publishedAt,
    score: scoreRedditPost(post),
    rawPayload: {
      score: post.score,
      numComments: post.numComments,
      upvoteRatio: post.upvoteRatio,
    },
  };
}
