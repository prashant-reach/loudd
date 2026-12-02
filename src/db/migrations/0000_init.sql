CREATE TYPE "public"."critic_verdict" AS ENUM('ship', 'revise', 'kill');--> statement-breakpoint
CREATE TYPE "public"."mode" AS ENUM('punch', 'narrative');--> statement-breakpoint
CREATE TYPE "public"."post_status" AS ENUM('draft', 'review_needed', 'ready', 'scheduled', 'published', 'killed');--> statement-breakpoint
CREATE TYPE "public"."topic_status" AS ENUM('inbox', 'later', 'approved', 'rejected', 'in_progress', 'completed');--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "ab_variants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"script_id" uuid NOT NULL,
	"variant_index" integer NOT NULL,
	"variant_script" jsonb NOT NULL,
	"hypothesis" text,
	"post_id" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "bible_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"path" text NOT NULL,
	"content" text NOT NULL,
	"edited_by" text,
	"edit_reason" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "captions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"script_id" uuid NOT NULL,
	"variants" jsonb NOT NULL,
	"hashtags" jsonb NOT NULL,
	"disclaimer" text,
	"selected_variant_index" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "captions_script_id_unique" UNIQUE("script_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "critiques" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"script_id" uuid NOT NULL,
	"critic" text NOT NULL,
	"verdict" "critic_verdict" NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "cron_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"route" text NOT NULL,
	"status" text NOT NULL,
	"started_at" timestamp DEFAULT now() NOT NULL,
	"completed_at" timestamp,
	"duration_ms" integer,
	"error" text,
	"payload" jsonb
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "editor_briefs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"script_id" uuid NOT NULL,
	"brief" jsonb NOT NULL,
	"editor_marked_ready" boolean DEFAULT false,
	"editor_marked_ready_at" timestamp,
	"editor_notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "editor_briefs_script_id_unique" UNIQUE("script_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "manager_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"thread_id" uuid NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "performance_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"post_id" uuid NOT NULL,
	"snapshot_at" timestamp DEFAULT now() NOT NULL,
	"views" integer,
	"reach" integer,
	"impressions" integer,
	"saves" integer,
	"shares" integer,
	"comments" integer,
	"likes" integer,
	"follows_from_post" integer,
	"avg_watch_seconds" real,
	"retention_curve" jsonb
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"script_id" uuid NOT NULL,
	"status" "post_status" DEFAULT 'draft' NOT NULL,
	"scheduled_for" timestamp,
	"scheduled_by" text,
	"published_at" timestamp,
	"ig_media_container_id" text,
	"ig_post_id" text,
	"video_asset_url" text,
	"cover_asset_url" text,
	"video_uploaded_at" timestamp,
	"video_uploaded_by" text,
	"cut_approved_at" timestamp,
	"cut_approved_by" text,
	"publish_attempts" integer DEFAULT 0,
	"publish_error" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "research_signals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source" text NOT NULL,
	"source_url" text,
	"title" text NOT NULL,
	"summary" text,
	"published_at" timestamp,
	"observed_at" timestamp DEFAULT now() NOT NULL,
	"score" real,
	"raw_payload" jsonb,
	"consumed_by_researcher" boolean DEFAULT false
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "scripts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"topic_id" uuid,
	"topic_title" text NOT NULL,
	"host" text NOT NULL,
	"ip_slug" text NOT NULL,
	"format_slug" text NOT NULL,
	"mode" "mode" NOT NULL,
	"notes" text,
	"script" jsonb NOT NULL,
	"linter" jsonb NOT NULL,
	"revisions_used" integer DEFAULT 0,
	"ready_for_review" boolean DEFAULT false NOT NULL,
	"human_approved" boolean DEFAULT false,
	"human_approved_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "topics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"summary" text,
	"source" text,
	"source_url" text,
	"score" real,
	"score_reason" text,
	"suggested_host" text,
	"suggested_ip" text,
	"suggested_format" text,
	"suggested_mode" "mode",
	"content_type" text,
	"series_key" text,
	"series_part" text,
	"direction" text,
	"status" "topic_status" DEFAULT 'inbox' NOT NULL,
	"notes" text,
	"sources" jsonb,
	"what_works" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "ab_variants" ADD CONSTRAINT "ab_variants_script_id_scripts_id_fk" FOREIGN KEY ("script_id") REFERENCES "public"."scripts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "ab_variants" ADD CONSTRAINT "ab_variants_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "captions" ADD CONSTRAINT "captions_script_id_scripts_id_fk" FOREIGN KEY ("script_id") REFERENCES "public"."scripts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "critiques" ADD CONSTRAINT "critiques_script_id_scripts_id_fk" FOREIGN KEY ("script_id") REFERENCES "public"."scripts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "editor_briefs" ADD CONSTRAINT "editor_briefs_script_id_scripts_id_fk" FOREIGN KEY ("script_id") REFERENCES "public"."scripts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "performance_snapshots" ADD CONSTRAINT "performance_snapshots_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "posts" ADD CONSTRAINT "posts_script_id_scripts_id_fk" FOREIGN KEY ("script_id") REFERENCES "public"."scripts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "scripts" ADD CONSTRAINT "scripts_topic_id_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."topics"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ab_script_idx" ON "ab_variants" USING btree ("script_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "bible_history_path_idx" ON "bible_history" USING btree ("path");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "bible_history_created_idx" ON "bible_history" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cron_runs_route_idx" ON "cron_runs" USING btree ("route");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cron_runs_started_idx" ON "cron_runs" USING btree ("started_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "manager_messages_thread_idx" ON "manager_messages" USING btree ("thread_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "manager_messages_created_idx" ON "manager_messages" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "perf_post_idx" ON "performance_snapshots" USING btree ("post_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "perf_snapshot_idx" ON "performance_snapshots" USING btree ("snapshot_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "posts_status_idx" ON "posts" USING btree ("status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "posts_scheduled_idx" ON "posts" USING btree ("scheduled_for");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "research_signals_source_idx" ON "research_signals" USING btree ("source");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "research_signals_observed_idx" ON "research_signals" USING btree ("observed_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "research_signals_consumed_idx" ON "research_signals" USING btree ("consumed_by_researcher");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "scripts_host_idx" ON "scripts" USING btree ("host");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "scripts_ip_idx" ON "scripts" USING btree ("ip_slug");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "scripts_created_idx" ON "scripts" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "topics_status_idx" ON "topics" USING btree ("status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "topics_created_idx" ON "topics" USING btree ("created_at");