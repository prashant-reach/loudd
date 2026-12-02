import { NextResponse } from "next/server";

import { publishReel } from "@/integrations/instagram";
import { withCronRun } from "@/lib/persistence/cron-runs";
import { loadBundle } from "@/lib/persistence/bundles";
import { listDuePosts, markPublishFailed, markPublished } from "@/lib/persistence/posts";
import { isVercelCron } from "@/lib/cron-auth";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Scheduled-publisher cron: polls posts with status='scheduled' and scheduled_for <= now,
 * publishes them via IG Graph API, updates their state.
 *
 * Recommended schedule: every 5 minutes (vercel.json).
 *
 * Without IG env vars set: publishReel mocks the call (success), and posts still move to
 * 'published' status — useful for end-to-end testing.
 */
export async function GET(req: Request) {
  if (!isVercelCron(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return await withCronRun("scheduled-publisher", async () => {
    const due = await listDuePosts();
    const results: Array<{ scriptId: string; status: "published" | "failed"; error?: string; igPostId?: string }> = [];

    for (const post of due) {
      if (!post.videoAssetUrl) {
        await markPublishFailed({ postId: post.id, error: "No video URL attached" });
        results.push({ scriptId: post.scriptId, status: "failed", error: "no_video_url" });
        continue;
      }

      const bundle = await loadBundle(post.scriptId);
      if (!bundle) {
        await markPublishFailed({ postId: post.id, error: "Bundle not found" });
        results.push({ scriptId: post.scriptId, status: "failed", error: "bundle_missing" });
        continue;
      }

      // Pick the first caption variant by default (team can override by setting selectedVariantIndex)
      const caption = bundle.caption.variants[0]?.text ?? "";
      const fullCaption = [caption, "", bundle.caption.hashtags.join(" "), bundle.caption.disclaimer ?? ""]
        .filter(Boolean)
        .join("\n");

      const result = await publishReel({
        videoUrl: post.videoAssetUrl,
        coverUrl: post.coverAssetUrl ?? undefined,
        caption: fullCaption,
        shareToFeed: true,
      });

      if (result.success && result.igPostId) {
        await markPublished({
          postId: post.id,
          igPostId: result.igPostId,
          igMediaContainerId: result.igMediaContainerId,
        });
        results.push({ scriptId: post.scriptId, status: "published", igPostId: result.igPostId });
      } else {
        await markPublishFailed({ postId: post.id, error: result.error ?? "unknown" });
        results.push({ scriptId: post.scriptId, status: "failed", error: result.error });
      }
    }

    return {
      result: NextResponse.json({ ok: true, dueCount: due.length, results }),
      payload: { dueCount: due.length, publishedCount: results.filter((r) => r.status === "published").length },
    };
  });
}
