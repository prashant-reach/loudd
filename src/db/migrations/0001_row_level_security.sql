-- Enable row-level security on every table, with no policies.
--
-- The app connects through DATABASE_URL as the table owner (or service role),
-- which bypasses RLS, so the app keeps working. The public `anon` role that
-- ships in browser bundles (NEXT_PUBLIC_SUPABASE_ANON_KEY) is denied on every
-- table, so nobody can read your data through the Supabase REST endpoint.
--
-- If you later want browser-side reads via supabase-js, add policies, e.g.:
--   CREATE POLICY "team_reads" ON topics FOR SELECT TO authenticated USING (true);

ALTER TABLE topics                  ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE scripts                 ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE critiques               ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE editor_briefs           ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE captions                ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE posts                   ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE performance_snapshots   ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE ab_variants             ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE bible_history           ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE manager_messages        ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE cron_runs               ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE research_signals        ENABLE ROW LEVEL SECURITY;
