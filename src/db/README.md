# Database

Postgres schema for the Loudd content system. Runs on Supabase Postgres (or any Postgres). Drizzle ORM.

## Tables

| Table | Purpose |
|---|---|
| `topics` | Research candidates, scored, with suggested host/IP/format/mode. Approved topics become scripts. |
| `scripts` | Generated script bundles with linter results + revision count. |
| `critiques` | Critic runs (InstaExpert + AnxiousViewer) per script. |
| `editor_briefs` | Structured editor handoffs. Includes editor's "mark ready" state. |
| `captions` | Caption variants + hashtags. Tracks which variant the team selected. |
| `posts` | Scheduled / published posts. Stores IG Media Container IDs + Post IDs. |
| `performance_snapshots` | Periodic IG analytics snapshots per post (views, retention curve, saves, etc.). |
| `ab_variants` | A/B variant tracking (Phase 4). |
| `bible_history` | Versioned bible edits — rollback safety. Every edit creates a row. |
| `manager_messages` | Manager Chat thread history. |

## Setup

1. Provision Postgres (Supabase recommended; their free tier is plenty for daily-cadence content).
2. Set `DATABASE_URL` in `.env.local`.
3. Run migrations:

```bash
pnpm db:generate   # creates migration files from schema
pnpm db:push       # applies to your database
pnpm db:studio     # opens Drizzle Studio (browse data)
```

## Graceful degradation

The DB client is lazy. If `DATABASE_URL` is not set, `getDb()` returns `null` and the rest of the system falls back to disk-based bundle storage (`generated/` directory). This lets you run the CLI + Studio entirely offline.

Pages and APIs that need persistence check `getDb()` for null and either:
- Use disk fallback (for bundles)
- Render an "DB not configured" message

## When you do connect the DB

The persistence layer will:
- Auto-snapshot every script generation into `scripts` + related tables
- Track every bible edit in `bible_history`
- Sync IG performance data via the Analyst loop (Phase 3)
- Power the Topic Inbox, Calendar, and Manager Chat with real data

Until then: the CLI + disk-based Studio work fully without a database.
