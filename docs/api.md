# HTTP API

Every route lives under `src/app/api`. Requests and responses are JSON. Inputs are validated with zod; a bad request returns `400` with the validation issues.

**Auth.** With Supabase configured, every route requires a signed-in team member (session cookie) unless marked *public* below. Team routes that call the model are also rate-limited per user. Cron routes take `Authorization: Bearer $CRON_SECRET` instead of a session.

## Generation

### `POST /api/generate`
Runs the full pipeline and saves the bundle. Rate limit: 20 per hour per user. Can take a few minutes.

```json
{
  "topic": "Should I worry that my SIP returns have been flat for 18 months?",
  "host": "neel",
  "ipSlug": "should-i-worry-about-this",
  "formatSlug": "handwritten-screen-share",
  "mode": "narrative",
  "notes": "optional extra direction",
  "seriesPart": "optional installment label"
}
```

`host` must be a slug from `bible/hosts/`. Returns the bundle ID and the full bundle (script, linter result, critiques, editor brief, caption).

### `POST /api/companions`
`{ "bundleId": "...", "types": ["carousel", "x-thread"] }`. Generates companion posts for an existing bundle.

### `POST /api/variant`
`{ "bundleId": "...", "hypothesis": "a shorter hook performs better on talking-head posts" }`. Generates an A/B variant.

### `POST /api/demo`
Saves a canned bundle without calling the model. Useful to check the brief page renders.

## Research and topics

### `POST /api/research`
Runs the Researcher and Curator and saves candidates to the Inbox. Rate limit: 10 per hour per user.
`{ "count": 5, "context": "optional pasted notes or headlines", "hostBias": "maya" }`

### `GET /api/topics`
Lists topics. Optional query `status`: `inbox`, `later`, `approved`, `rejected`, `in_progress` or `completed`.

### `POST /api/topics`
Creates a topic manually: `title`, `summary`, `viewerWorry`, `suggestedHost`, `suggestedIp`, `suggestedFormat`, `suggestedMode`, plus optional `score`, `scoreReason`, `source`, `contentType`, `seriesKey`, `seriesPart`.

### `PATCH /api/topics`
Bulk status change: `{ "ids": ["..."], "status": "approved" }` (up to 200).

### `GET | PATCH | DELETE /api/topics/[id]`
Read, update (`status`, `direction`: a note to the scriptwriter) or delete one topic.

### `GET | POST /api/competitor-monitor`
Runs the YouTube competitor monitor against `research.competitors` in `channel.md`.

## Editor handoff (public)

These power the `/brief/[id]` page so an editor without an account can work from a link.

| Route | Auth | Body |
|---|---|---|
| `POST /api/brief/[id]/video` | public, rate-limited | `{ "videoUrl": "https://..." }`: attach the cut |
| `POST /api/brief/[id]/mark-ready` | public, rate-limited | marks the cut ready for review |
| `POST /api/brief/[id]/approve-cut` | team | approves the cut |
| `POST /api/brief/[id]/schedule` | team | `{ "scheduledFor": "2026-12-05T13:30:00Z" }` |

## Bible

| Route | Description |
|---|---|
| `GET /api/bible?path=voice.md` | Read a bible file (path relative to `bible/`) |
| `PUT /api/bible?path=voice.md` | `{ "content": "..." }`: save a bible file (needs a writable filesystem) |
| `GET /api/bible/history?path=...` | Edit history (database) |
| `POST /api/bible/history` | `{ "path", "versionId", "content" }`: restore a previous version |
| `POST /api/persona` | `{ "host": "maya", "answers": {...} }`: append questionnaire answers to a host file |

## Manager and analytics

| Route | Description |
|---|---|
| `POST /api/manager` | `{ "userMessage": "...", "threadId": "uuid?" }`: one Manager chat turn. Rate limit 60 per hour. |
| `GET /api/manager/threads` | Recent chat threads |
| `POST /api/analyst` | `{ "window": "last 7 days", "posts": [...] }`: Analyst report from performance data |
| `POST /api/publish` | `{ "videoUrl", "caption", "coverUrl?", "shareToFeed?" }`: publish a Reel via the Instagram Graph API (mocked when not configured) |
| `GET /api/ops/cron-runs` | Recent scheduled-job runs |

## Meta (public)

| Route | Description |
|---|---|
| `GET /api/health` | Provider, models and which integrations are configured (booleans only, never values). `?llm=<LLM_PROBE_TOKEN>` adds a live model call. |
| `GET /api/options` | Channel name, hosts (slug, name, tagline, color, position), modes, IPs and formats. Drives the UI's dropdowns. |

## Cron (bearer token)

`GET /api/cron/research-ingest` (also `POST`), `/api/cron/researcher`, `/api/cron/analyst-weekly`, `/api/cron/competitor-monitor`, `/api/cron/scheduled-publisher`. See [architecture](architecture.md#scheduled-jobs).
