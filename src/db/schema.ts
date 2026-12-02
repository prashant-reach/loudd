import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

// ---------- Enums ----------

// Hosts are free text (slug of bible/hosts/<slug>.md), validated in the app layer,
// so adding a host never needs a migration.
export const modeEnum = pgEnum("mode", ["punch", "narrative"]);
export const topicStatusEnum = pgEnum("topic_status", [
  "inbox",
  "later",
  "approved",
  "rejected",
  "in_progress",
  "completed",
]);
export const postStatusEnum = pgEnum("post_status", [
  "draft",
  "review_needed",
  "ready",
  "scheduled",
  "published",
  "killed",
]);
export const criticVerdictEnum = pgEnum("critic_verdict", ["ship", "revise", "kill"]);

// ---------- Topics (Research candidates) ----------

export const topics = pgTable(
  "topics",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    summary: text("summary"),
    source: text("source"), // e.g. "x.com/user/status/123" or "manual"
    sourceUrl: text("source_url"),
    score: real("score"), // 0-1 relevance score from Researcher
    scoreReason: text("score_reason"),
    suggestedHost: text("suggested_host"),
    suggestedIp: text("suggested_ip"),
    suggestedFormat: text("suggested_format"),
    suggestedMode: modeEnum("suggested_mode"),
    /** Content lane: news | evergreen | series | seasonal | cultural. Drives the inbox mix. */
    contentType: text("content_type"),
    /** When contentType === "series": the series slug (e.g. "money-if", "portfolio-review-90s"). */
    seriesKey: text("series_key"),
    /** Human label for which installment this is (e.g. "Salary < ₹50k", "Part 1 of 3"). */
    seriesPart: text("series_part"),
    /** Team's steer on the angle/direction for this topic — passed to the scriptwriter as notes. */
    direction: text("direction"),
    status: topicStatusEnum("status").notNull().default("inbox"),
    notes: text("notes"),
    /** Cited research signals — array of { source, title, url?, engagementNote? } */
    sources: jsonb("sources"),
    /** Researcher's note on why this is worth doing now. */
    whatWorks: text("what_works"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    statusIdx: index("topics_status_idx").on(t.status),
    createdIdx: index("topics_created_idx").on(t.createdAt),
  }),
);

// ---------- Scripts (generated bundles) ----------

export const scripts = pgTable(
  "scripts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    topicId: uuid("topic_id").references(() => topics.id),
    topicTitle: text("topic_title").notNull(),
    host: text("host").notNull(),
    ipSlug: text("ip_slug").notNull(),
    formatSlug: text("format_slug").notNull(),
    mode: modeEnum("mode").notNull(),
    notes: text("notes"),
    script: jsonb("script").notNull(), // ScriptOutput JSON
    linter: jsonb("linter").notNull(), // LinterResult JSON
    revisionsUsed: integer("revisions_used").default(0),
    readyForReview: boolean("ready_for_review").notNull().default(false),
    humanApproved: boolean("human_approved").default(false),
    humanApprovedAt: timestamp("human_approved_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    hostIdx: index("scripts_host_idx").on(t.host),
    ipIdx: index("scripts_ip_idx").on(t.ipSlug),
    createdIdx: index("scripts_created_idx").on(t.createdAt),
  }),
);

// ---------- Critic runs ----------

export const critiques = pgTable("critiques", {
  id: uuid("id").primaryKey().defaultRandom(),
  scriptId: uuid("script_id")
    .references(() => scripts.id, { onDelete: "cascade" })
    .notNull(),
  critic: text("critic").notNull(), // "insta-expert" | "anxious-viewer"
  verdict: criticVerdictEnum("verdict").notNull(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------- Editor briefs ----------

export const editorBriefs = pgTable("editor_briefs", {
  id: uuid("id").primaryKey().defaultRandom(),
  scriptId: uuid("script_id")
    .references(() => scripts.id, { onDelete: "cascade" })
    .notNull()
    .unique(),
  brief: jsonb("brief").notNull(), // EditorBriefOutput JSON
  editorMarkedReady: boolean("editor_marked_ready").default(false),
  editorMarkedReadyAt: timestamp("editor_marked_ready_at"),
  editorNotes: text("editor_notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------- Captions ----------

export const captions = pgTable("captions", {
  id: uuid("id").primaryKey().defaultRandom(),
  scriptId: uuid("script_id")
    .references(() => scripts.id, { onDelete: "cascade" })
    .notNull()
    .unique(),
  variants: jsonb("variants").notNull(),
  hashtags: jsonb("hashtags").notNull(),
  disclaimer: text("disclaimer"),
  selectedVariantIndex: integer("selected_variant_index"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------- Posts (scheduled / published) ----------

export const posts = pgTable(
  "posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    scriptId: uuid("script_id")
      .references(() => scripts.id, { onDelete: "cascade" })
      .notNull(),
    status: postStatusEnum("status").notNull().default("draft"),
    scheduledFor: timestamp("scheduled_for"),
    scheduledBy: text("scheduled_by"),
    publishedAt: timestamp("published_at"),
    igMediaContainerId: text("ig_media_container_id"),
    igPostId: text("ig_post_id"),
    videoAssetUrl: text("video_asset_url"),
    coverAssetUrl: text("cover_asset_url"),
    videoUploadedAt: timestamp("video_uploaded_at"),
    videoUploadedBy: text("video_uploaded_by"),
    cutApprovedAt: timestamp("cut_approved_at"),
    cutApprovedBy: text("cut_approved_by"),
    publishAttempts: integer("publish_attempts").default(0),
    publishError: text("publish_error"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => ({
    statusIdx: index("posts_status_idx").on(t.status),
    scheduledIdx: index("posts_scheduled_idx").on(t.scheduledFor),
  }),
);

// ---------- Cron runs (observability) ----------

export const cronRuns = pgTable(
  "cron_runs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    route: text("route").notNull(),
    status: text("status").notNull(), // "running" | "ok" | "error"
    startedAt: timestamp("started_at").notNull().defaultNow(),
    completedAt: timestamp("completed_at"),
    durationMs: integer("duration_ms"),
    error: text("error"),
    payload: jsonb("payload"), // arbitrary result metadata
  },
  (t) => ({
    routeIdx: index("cron_runs_route_idx").on(t.route),
    startedIdx: index("cron_runs_started_idx").on(t.startedAt),
  }),
);

// ---------- Research signals (raw scraped data from news/reddit/X) ----------

export const researchSignals = pgTable(
  "research_signals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    source: text("source").notNull(), // "moneycontrol" | "et" | "livemint" | "reddit-r/IndiaInvestments" | "x" | etc.
    sourceUrl: text("source_url"),
    title: text("title").notNull(),
    summary: text("summary"),
    publishedAt: timestamp("published_at"),
    observedAt: timestamp("observed_at").notNull().defaultNow(),
    score: real("score"), // sentiment / relevance score 0-1
    rawPayload: jsonb("raw_payload"),
    consumedByResearcher: boolean("consumed_by_researcher").default(false),
  },
  (t) => ({
    sourceIdx: index("research_signals_source_idx").on(t.source),
    observedIdx: index("research_signals_observed_idx").on(t.observedAt),
    consumedIdx: index("research_signals_consumed_idx").on(t.consumedByResearcher),
  }),
);

// ---------- Performance snapshots (IG analytics) ----------

export const performanceSnapshots = pgTable(
  "performance_snapshots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    postId: uuid("post_id")
      .references(() => posts.id, { onDelete: "cascade" })
      .notNull(),
    snapshotAt: timestamp("snapshot_at").notNull().defaultNow(),
    views: integer("views"),
    reach: integer("reach"),
    impressions: integer("impressions"),
    saves: integer("saves"),
    shares: integer("shares"),
    comments: integer("comments"),
    likes: integer("likes"),
    followsFromPost: integer("follows_from_post"),
    avgWatchSeconds: real("avg_watch_seconds"),
    retentionCurve: jsonb("retention_curve"), // { "1s": 0.97, "3s": 0.84, ... }
  },
  (t) => ({
    postIdx: index("perf_post_idx").on(t.postId),
    snapshotIdx: index("perf_snapshot_idx").on(t.snapshotAt),
  }),
);

// ---------- A/B variants ----------

export const abVariants = pgTable(
  "ab_variants",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    scriptId: uuid("script_id")
      .references(() => scripts.id, { onDelete: "cascade" })
      .notNull(),
    variantIndex: integer("variant_index").notNull(),
    variantScript: jsonb("variant_script").notNull(),
    hypothesis: text("hypothesis"), // e.g. "shorter hook performs better on Mondays"
    postId: uuid("post_id").references(() => posts.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    scriptIdx: index("ab_script_idx").on(t.scriptId),
  }),
);

// ---------- Bible version history (rollback safety) ----------

export const bibleHistory = pgTable(
  "bible_history",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    path: text("path").notNull(), // relative to bible/
    content: text("content").notNull(),
    editedBy: text("edited_by"), // user email or "system"
    editReason: text("edit_reason"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    pathIdx: index("bible_history_path_idx").on(t.path),
    createdIdx: index("bible_history_created_idx").on(t.createdAt),
  }),
);

// ---------- Manager chat messages ----------

export const managerMessages = pgTable(
  "manager_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    threadId: uuid("thread_id").notNull(),
    role: text("role").notNull(), // "user" | "assistant"
    content: text("content").notNull(),
    metadata: jsonb("metadata"), // tool calls, agent steps, etc.
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    threadIdx: index("manager_messages_thread_idx").on(t.threadId),
    createdIdx: index("manager_messages_created_idx").on(t.createdAt),
  }),
);

// ---------- Aggregates / views (computed in SQL when needed) ----------

export const checkSchema = sql`SELECT 1`; // marker so this file is referenced
