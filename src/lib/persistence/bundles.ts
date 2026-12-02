/**
 * Bundle persistence — DB primary, disk fallback.
 *
 * If DATABASE_URL is set, scripts/critiques/editor-briefs/captions/posts are stored in Postgres
 * via Drizzle (works on Vercel serverless). If not, they're stored on disk in `generated/`
 * (works locally, simple CLI use, no DB needed).
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { and, desc, eq } from "drizzle-orm";

import { getDb, schema } from "@/db/client";
import type {
  CaptionOutput,
  CriticReport,
  EditorBriefOutput,
  FullBundle,
  HostSlug,
  LinterResult,
  Mode,
  ScriptInput,
  ScriptOutput,
} from "@/agents/shared/types";

const GENERATED_ROOT = join(process.cwd(), "generated");

/**
 * Defensively coerce a value to an array. Agents occasionally return a list field as a
 * stringified JSON array (e.g. caption.variants), which gets stored as a JSON string in
 * jsonb. The brief page is a shareable, public page — it must never 500 on one bad field,
 * so we parse-if-string and fall back to [].
 */
function coerceArray<T>(v: unknown): T[] {
  if (Array.isArray(v)) return v as T[];
  if (typeof v === "string") {
    try {
      const parsed = JSON.parse(v);
      if (Array.isArray(parsed)) return parsed as T[];
    } catch {
      /* not JSON — fall through */
    }
  }
  return [];
}

export interface BundleSummary {
  id: string;
  host: HostSlug;
  ip: string;
  topic: string;
  createdAt: Date;
  ready: boolean;
  editorMarkedReady?: boolean;
}

function newBundleId(host: string, ip: string): string {
  const ts = new Date().toISOString().replace(/[:.]/g, "-");
  return `${ts}_${host}_${ip}`;
}

/**
 * Save a full bundle. Returns the bundle's id (UUID if DB, timestamp slug if disk).
 */
export async function saveBundle(input: ScriptInput, bundle: FullBundle): Promise<string> {
  const db = getDb();
  if (db) {
    // DB path
    const [script] = await db
      .insert(schema.scripts)
      .values({
        topicTitle: input.topic,
        host: input.host,
        ipSlug: input.ipSlug,
        formatSlug: input.formatSlug,
        mode: input.mode,
        notes: input.notes,
        script: bundle.script,
        linter: bundle.linter,
        readyForReview: bundle.ready_for_human_review,
      })
      .returning({ id: schema.scripts.id });

    if (!script) throw new Error("Failed to insert script row");
    const id = script.id;

    if (bundle.critics.length > 0) {
      await db.insert(schema.critiques).values(
        bundle.critics.map((c) => ({
          scriptId: id,
          critic: c.critic,
          verdict: c.verdict ?? "revise",
          body: (c.body && c.body.trim()) || "(critic returned empty body)",
        })),
      );
    }

    await db.insert(schema.editorBriefs).values({
      scriptId: id,
      brief: bundle.editorBrief,
    });

    await db.insert(schema.captions).values({
      scriptId: id,
      variants: bundle.caption.variants,
      hashtags: bundle.caption.hashtags,
      disclaimer: bundle.caption.disclaimer,
    });

    await db.insert(schema.posts).values({
      scriptId: id,
      status: bundle.ready_for_human_review ? "review_needed" : "draft",
    });

    return id;
  }

  // Disk fallback
  const id = newBundleId(input.host, input.ipSlug);
  const dir = join(GENERATED_ROOT, id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "bundle.json"), JSON.stringify(bundle, null, 2));
  return id;
}

/**
 * Load a single bundle by id.
 */
export async function loadBundle(id: string): Promise<FullBundle | null> {
  const db = getDb();
  if (db) {
    const [script] = await db
      .select()
      .from(schema.scripts)
      .where(eq(schema.scripts.id, id))
      .limit(1);
    if (!script) return null;

    const [brief] = await db
      .select()
      .from(schema.editorBriefs)
      .where(eq(schema.editorBriefs.scriptId, id))
      .limit(1);

    const [cap] = await db
      .select()
      .from(schema.captions)
      .where(eq(schema.captions.scriptId, id))
      .limit(1);

    const critics = await db
      .select()
      .from(schema.critiques)
      .where(eq(schema.critiques.scriptId, id));

    return {
      input: {
        topic: script.topicTitle,
        host: script.host as HostSlug,
        ipSlug: script.ipSlug,
        formatSlug: script.formatSlug,
        mode: script.mode as Mode,
        notes: script.notes ?? undefined,
      },
      script: script.script as ScriptOutput,
      linter: script.linter as LinterResult,
      critics: critics.map((c) => ({
        critic: c.critic as CriticReport["critic"],
        verdict: c.verdict as CriticReport["verdict"],
        body: c.body,
      })),
      editorBrief: ((): EditorBriefOutput => {
        const b = brief?.brief as Partial<EditorBriefOutput> | undefined;
        return {
          format: b?.format ?? script.formatSlug,
          shot_list: coerceArray<EditorBriefOutput["shot_list"][number]>(b?.shot_list),
          b_roll: coerceArray<string>(b?.b_roll),
          on_screen_text: coerceArray<EditorBriefOutput["on_screen_text"][number]>(b?.on_screen_text),
          subtitle_style: b?.subtitle_style ?? "",
          music_vibe: b?.music_vibe ?? "",
          cuts: b?.cuts ?? "",
          references: coerceArray<string>(b?.references),
          redactions: coerceArray<string>(b?.redactions),
        };
      })(),
      caption: {
        variants: coerceArray<CaptionOutput["variants"][number]>(cap?.variants),
        hashtags: coerceArray<string>(cap?.hashtags),
        disclaimer: cap?.disclaimer ?? null,
      },
      ready_for_human_review: script.readyForReview,
    };
  }

  // Disk fallback
  const jsonPath = join(GENERATED_ROOT, id, "bundle.json");
  if (!existsSync(jsonPath)) return null;
  try {
    return JSON.parse(readFileSync(jsonPath, "utf-8")) as FullBundle;
  } catch {
    return null;
  }
}

/**
 * List bundles, newest first.
 */
export async function listBundles(): Promise<BundleSummary[]> {
  const db = getDb();
  if (db) {
    const rows = await db
      .select({
        id: schema.scripts.id,
        host: schema.scripts.host,
        ipSlug: schema.scripts.ipSlug,
        topicTitle: schema.scripts.topicTitle,
        createdAt: schema.scripts.createdAt,
        readyForReview: schema.scripts.readyForReview,
      })
      .from(schema.scripts)
      .orderBy(desc(schema.scripts.createdAt))
      .limit(200);

    return rows.map((r) => ({
      id: r.id,
      host: r.host as HostSlug,
      ip: r.ipSlug,
      topic: r.topicTitle,
      createdAt: r.createdAt,
      ready: r.readyForReview,
    }));
  }

  // Disk fallback
  if (!existsSync(GENERATED_ROOT)) return [];
  const out: BundleSummary[] = [];
  for (const entry of readdirSync(GENERATED_ROOT)) {
    const dir = join(GENERATED_ROOT, entry);
    const jsonPath = join(dir, "bundle.json");
    if (!existsSync(jsonPath)) continue;
    try {
      const bundle = JSON.parse(readFileSync(jsonPath, "utf-8")) as FullBundle;
      const st = statSync(jsonPath);
      out.push({
        id: entry,
        host: bundle.input.host,
        ip: bundle.input.ipSlug,
        topic: bundle.input.topic,
        createdAt: st.mtime,
        ready: bundle.ready_for_human_review,
      });
    } catch {
      // skip malformed
    }
  }
  return out.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

/**
 * Mark the editor brief ready for cut review. Editor-facing action — no auth required
 * since the brief page is intentionally shareable.
 */
export async function markEditorReady(scriptId: string, editorNotes?: string): Promise<boolean> {
  const db = getDb();
  if (!db) return false; // disk mode doesn't track this — should be DB-backed in production
  const updated = await db
    .update(schema.editorBriefs)
    .set({
      editorMarkedReady: true,
      editorMarkedReadyAt: new Date(),
      editorNotes: editorNotes ?? null,
    })
    .where(eq(schema.editorBriefs.scriptId, scriptId))
    .returning({ id: schema.editorBriefs.id });
  return updated.length > 0;
}

export async function markScriptApprovedByHuman(scriptId: string): Promise<boolean> {
  const db = getDb();
  if (!db) return false;
  const updated = await db
    .update(schema.scripts)
    .set({ humanApproved: true, humanApprovedAt: new Date() })
    .where(eq(schema.scripts.id, scriptId))
    .returning({ id: schema.scripts.id });
  return updated.length > 0;
}
