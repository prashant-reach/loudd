/**
 * Instagram Graph API integration — Phase 3.
 *
 * Real publishing + analytics requires:
 *   META_APP_ID, META_APP_SECRET, IG_BUSINESS_ACCOUNT_ID, IG_LONG_LIVED_TOKEN
 * set in .env.local. Without these, the functions return mocked responses so
 * the rest of the pipeline can be developed offline.
 *
 * Reference: https://developers.facebook.com/docs/instagram-platform/content-publishing
 */

const IG_API_BASE = "https://graph.facebook.com/v21.0";

export interface PublishParams {
  videoUrl: string; // public URL to the rendered Reel (mp4)
  coverUrl?: string; // public URL to the cover image
  caption: string;
  shareToFeed?: boolean;
}

export interface PublishResult {
  success: boolean;
  igMediaContainerId?: string;
  igPostId?: string;
  error?: string;
  mock?: boolean;
}

function isConfigured(): boolean {
  return Boolean(process.env.IG_BUSINESS_ACCOUNT_ID && process.env.IG_LONG_LIVED_TOKEN);
}

/**
 * Publish a Reel via Instagram Graph API. Two-step process:
 *   1. Create a media container (uploads URL is downloaded by Meta)
 *   2. Publish the container
 * Mocked if env vars aren't set.
 */
export async function publishReel(params: PublishParams): Promise<PublishResult> {
  if (!isConfigured()) {
    return {
      success: true,
      mock: true,
      igMediaContainerId: `mock_container_${Date.now()}`,
      igPostId: `mock_post_${Date.now()}`,
    };
  }

  const accountId = process.env.IG_BUSINESS_ACCOUNT_ID!;
  const token = process.env.IG_LONG_LIVED_TOKEN!;

  // Step 1 — create the container
  const containerUrl = new URL(`${IG_API_BASE}/${accountId}/media`);
  containerUrl.searchParams.set("media_type", "REELS");
  containerUrl.searchParams.set("video_url", params.videoUrl);
  containerUrl.searchParams.set("caption", params.caption);
  containerUrl.searchParams.set("share_to_feed", String(params.shareToFeed ?? true));
  if (params.coverUrl) containerUrl.searchParams.set("cover_url", params.coverUrl);
  containerUrl.searchParams.set("access_token", token);

  const containerResp = await fetch(containerUrl.toString(), { method: "POST" });
  if (!containerResp.ok) {
    return { success: false, error: `Container creation failed: ${await containerResp.text()}` };
  }
  const containerData = (await containerResp.json()) as { id?: string };
  if (!containerData.id) return { success: false, error: "No container ID returned" };

  // Wait for media to be processed (the IG API requires polling status)
  let status = "IN_PROGRESS";
  let attempts = 0;
  while (status === "IN_PROGRESS" && attempts < 30) {
    await new Promise((res) => setTimeout(res, 4000));
    const statusUrl = new URL(`${IG_API_BASE}/${containerData.id}`);
    statusUrl.searchParams.set("fields", "status_code");
    statusUrl.searchParams.set("access_token", token);
    const statusResp = await fetch(statusUrl.toString());
    const statusData = (await statusResp.json()) as { status_code?: string };
    status = statusData.status_code ?? "ERROR";
    attempts++;
  }

  if (status !== "FINISHED") {
    return { success: false, error: `Container status: ${status}`, igMediaContainerId: containerData.id };
  }

  // Step 2 — publish
  const publishUrl = new URL(`${IG_API_BASE}/${accountId}/media_publish`);
  publishUrl.searchParams.set("creation_id", containerData.id);
  publishUrl.searchParams.set("access_token", token);

  const publishResp = await fetch(publishUrl.toString(), { method: "POST" });
  if (!publishResp.ok) {
    return {
      success: false,
      error: `Publish failed: ${await publishResp.text()}`,
      igMediaContainerId: containerData.id,
    };
  }
  const publishData = (await publishResp.json()) as { id?: string };

  return {
    success: true,
    igMediaContainerId: containerData.id,
    igPostId: publishData.id,
  };
}

export interface InsightsResult {
  views?: number;
  reach?: number;
  impressions?: number;
  saves?: number;
  shares?: number;
  comments?: number;
  likes?: number;
  followsFromPost?: number;
  avgWatchSeconds?: number;
  mock?: boolean;
}

/**
 * Fetch insights for a published Reel.
 * Mocked if env vars aren't set.
 */
export async function fetchReelInsights(igPostId: string): Promise<InsightsResult> {
  if (!isConfigured()) {
    return {
      views: Math.floor(Math.random() * 50000),
      reach: Math.floor(Math.random() * 40000),
      saves: Math.floor(Math.random() * 2000),
      shares: Math.floor(Math.random() * 500),
      comments: Math.floor(Math.random() * 200),
      likes: Math.floor(Math.random() * 3000),
      followsFromPost: Math.floor(Math.random() * 80),
      avgWatchSeconds: Math.random() * 18 + 4,
      mock: true,
    };
  }

  const token = process.env.IG_LONG_LIVED_TOKEN!;
  const metrics = [
    "plays",
    "reach",
    "saved",
    "shares",
    "comments",
    "likes",
    "ig_reels_avg_watch_time",
    "ig_reels_aggregated_all_plays_count",
  ].join(",");

  const url = new URL(`${IG_API_BASE}/${igPostId}/insights`);
  url.searchParams.set("metric", metrics);
  url.searchParams.set("access_token", token);

  const resp = await fetch(url.toString());
  if (!resp.ok) {
    throw new Error(`Insights fetch failed: ${await resp.text()}`);
  }
  const data = (await resp.json()) as { data?: Array<{ name: string; values: Array<{ value: number }> }> };
  const map: Record<string, number> = {};
  for (const m of data.data ?? []) {
    map[m.name] = m.values?.[0]?.value ?? 0;
  }
  return {
    views: map.plays ?? map.ig_reels_aggregated_all_plays_count,
    reach: map.reach,
    saves: map.saved,
    shares: map.shares,
    comments: map.comments,
    likes: map.likes,
    avgWatchSeconds: map.ig_reels_avg_watch_time ? map.ig_reels_avg_watch_time / 1000 : undefined,
  };
}
