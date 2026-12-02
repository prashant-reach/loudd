# Deployment

Loudd is an internal tool for a content team: a few people, behind a login. Pick a host, turn on auth, set up the scheduled jobs, and go through the security checklist at the end.

## Option A: Vercel + Supabase

This is what the original channel ran on. Vercel hosts the app and runs the cron jobs in `vercel.json`; Supabase provides Postgres and Google sign-in.

### 1. Supabase

1. Create a Supabase project.
2. **Database.** Copy the connection string (use the *pooled* "transaction" connection for serverless). Locally, run the migrations against it once:
   ```bash
   DATABASE_URL="postgres://..." pnpm db:migrate
   ```
3. **Google sign-in.** In Google Cloud, create an OAuth client (type "Web application"). Add `https://<your-project>.supabase.co/auth/v1/callback` as an authorized redirect URI. In Supabase, under Authentication → Providers → Google, paste the client ID and secret.
4. **Redirect URLs.** Under Authentication → URL Configuration, set the site URL to your production URL and add `https://<your-domain>/auth/callback` (plus `http://localhost:3000/auth/callback` for local testing).

### 2. Vercel

1. Import the repository in Vercel. The framework preset (Next.js) and build command are detected automatically.
2. Add environment variables (Settings → Environment Variables):

   | Variable | Value |
   |---|---|
   | `ANTHROPIC_API_KEY` | your key (or the Bedrock variables) |
   | `DATABASE_URL` | Supabase pooled connection string |
   | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | from Supabase → Project Settings → API |
   | `TEAM_EMAIL_DOMAINS` and/or `TEAM_EMAILS` | who may sign in |
   | `CRON_SECRET` | `openssl rand -hex 32` |
   | research and publishing keys | as needed, see [configuration](configuration.md) |

3. Deploy. Check `https://<your-domain>/api/health`: every integration you configured should read `true`.

Generation can take a few minutes, and `vercel.json` raises the timeout of the long routes to 300 seconds. That needs a Vercel plan that allows it (Pro or above); on Hobby, long generations will time out.

**Bible edits on Vercel.** The filesystem is read-only at runtime, so the in-app bible editor cannot save there. Edit the bible in git and redeploy. Locally and on Docker with a mounted `bible/`, the in-app editor works.

## Option B: Docker (any server)

```bash
docker build -t loudd .
docker run -d --name loudd --env-file .env.local -p 3000:3000 \
  -v "$PWD/bible:/app/bible" \
  loudd
```

- Mounting `bible/` lets you change the channel without rebuilding and makes the in-app editor persist.
- Run migrations from any machine that can reach the database: `DATABASE_URL=... pnpm db:migrate`.
- Put it behind HTTPS (Caddy, nginx, a cloud load balancer). The app sends HSTS and an `upgrade-insecure-requests` CSP, so it expects to be served over TLS.

For a quick private instance with the bundled Postgres:

```bash
docker compose --profile app up --build
```

That compose profile sets `ALLOW_UNAUTHENTICATED=1`, so only use it on a machine nobody else can reach.

## Option C: plain Node

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm start      # serves on port 3000; set PORT to change it
```

## Scheduled jobs off Vercel

Call the cron routes from any scheduler with the bearer token. Example crontab (times are the server's local time):

```cron
0 3 * * *   curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://loudd.example.com/api/cron/research-ingest
30 4 * * *  curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://loudd.example.com/api/cron/researcher
0 5 * * 1   curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://loudd.example.com/api/cron/analyst-weekly
*/15 * * * * curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://loudd.example.com/api/cron/scheduled-publisher
```

Run history shows up on the `/ops` page.

## The scraper worker

Optional. It collects research signals on its own schedule and writes them to the same database. Deploy it as a container (Railway config included) next to the app. See [scraper-worker/README.md](../scraper-worker/README.md).

## Security checklist

Before you share the URL with anyone:

- [ ] **Auth is on.** Supabase variables set, and `TEAM_EMAIL_DOMAINS` or `TEAM_EMAILS` lists exactly your team. A production build without auth returns 503 by design; do not set `ALLOW_UNAUTHENTICATED=1` on a public host.
- [ ] **`CRON_SECRET` is set.** Without it, cron routes refuse all requests in production.
- [ ] **Migrations are applied**, including `0001_row_level_security`, so the public anon key cannot read tables.
- [ ] **`SUPABASE_SERVICE_ROLE_KEY` is not exposed** to the browser (it has no `NEXT_PUBLIC_` prefix; keep it that way).
- [ ] **`LLM_PROBE_TOKEN`**, if set, is long and random.
- [ ] **Spend limits** are set on your Anthropic or AWS account. API routes are rate-limited per user, but a limit at the provider is the real backstop.
- [ ] **Editor links.** `/brief/<id>` pages are public by design so an editor can open them without an account. With a database the IDs are random UUIDs; treat the links like unlisted share links.

Found a vulnerability? See [SECURITY.md](../SECURITY.md).
