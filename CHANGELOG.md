# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-12-02

First open-source release. Loudd previously ran a private daily Instagram Reels channel.

### Added
- Channel configuration in `bible/channel.md` (name, audience, region, hashtags, disclaimer, brand terms, research sources) and host frontmatter in `bible/hosts/*.md`. Hosts, research queries, subreddits, feeds and competitors are no longer hard-coded.
- Fictional demo channel "Quiet Money" with three hosts, so the pipeline runs out of the box.
- `pnpm check:bible` validates the bible; `pnpm test` runs it with the linter smoke test.
- Team allowlist via `TEAM_EMAIL_DOMAINS` / `TEAM_EMAILS` (replaces a single hard-coded domain).
- Production safety: builds without auth refuse to serve unless `ALLOW_UNAUTHENTICATED=1`; cron routes refuse without `CRON_SECRET` in production.
- Dockerfile (standalone Next.js), `docker-compose.yml` with Postgres, GitHub Actions CI.
- Documentation: getting started, architecture, customizing, configuration, deployment, API reference.

### Changed
- Anthropic API is the default LLM provider; Amazon Bedrock is optional. Default models are `claude-opus-5-5` (heavy) and `claude-sonnet-5-5` (light).
- Host columns in the database are plain text, so adding a host needs no migration. Migrations squashed into a clean initial set plus row-level security.
- Scraper worker: Instagram and X sources are off by default and require `I_ACCEPT_PLATFORM_TOS_RISK=1`; default sources are Reddit and YouTube.

### Fixed
- Research ingest no longer stores mock YouTube data as real signals when no API key is set.
- Scraper worker's Instagram source referenced config names that did not exist.
- `/api/demo` is no longer writable without login when auth is on.
