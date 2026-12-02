# Security policy

## Reporting a vulnerability

Please **do not open a public issue** for security problems. Report them privately through GitHub's [private vulnerability reporting](https://github.com/prashant-reach/loudd/security/advisories/new).

Include what you found, how to reproduce it, and the impact you expect. You should get an acknowledgement within a few days. Fixes are released as soon as practical, and reporters are credited unless they prefer otherwise.

## Supported versions

Only the latest release on `main` receives security fixes.

## Security model

Loudd is designed as an internal tool for a small team. In short:

- **Authentication** is Supabase (Google sign-in) plus an allowlist (`TEAM_EMAIL_DOMAINS` / `TEAM_EMAILS`). An empty allowlist admits nobody.
- **Production without auth is refused.** A production build with no Supabase configuration returns `503` on protected routes unless `ALLOW_UNAUTHENTICATED=1` is set deliberately.
- **Cron routes** require `Authorization: Bearer $CRON_SECRET`; with no secret they refuse every request in production.
- **Database**: every table has row-level security enabled with no policies, so the public Supabase anon key cannot read data. The app connects as the table owner.
- **Editor links** (`/brief/<id>`) are intentionally public, capability-style links. With a database, IDs are random UUIDs. Only the "attach video" and "mark ready" actions are available without login, and both are rate-limited.
- **Model spend**: routes that call the model are rate-limited per user. Set spend limits at your LLM provider as the real backstop.
- **Secrets** are read from environment variables only. `/api/health` reports whether an integration is configured, never its value.

## Scraper worker

The optional worker's Instagram and X sources use logged-in burner accounts and are off by default. Treat any captured session files as credentials: never commit them (they are git-ignored), and delete local copies after encoding them into your deployment's secrets.
