# Contributing to Loudd

Thanks for helping. Loudd is small enough that one person can understand all of it, and we want to keep it that way.

## Ways to help

- **Report a bug** with the steps to reproduce it (use the issue template).
- **Improve output quality.** The most valuable contributions are often a new linter rule, a sharper anti-AI tell, or a prompt fix with before/after examples.
- **Make it more niche-independent.** Some craft examples inside agent prompts still come from personal finance. Moving them into the bible, or making them configurable, is very welcome.
- **New research sources or publishers** (TikTok, YouTube Shorts upload, LinkedIn) behind the same optional, degrade-gracefully pattern as the existing ones.
- **Docs.** If something confused you during setup, it will confuse the next person.

For anything larger than a small fix, open an issue first so we can agree on the approach.

## Development setup

```bash
pnpm install
cp .env.example .env.local     # add ANTHROPIC_API_KEY for anything that calls the model
docker compose up -d db        # optional local Postgres
pnpm db:migrate                # if you set DATABASE_URL
pnpm dev
```

## Before you open a pull request

```bash
pnpm typecheck
pnpm test          # linter smoke test + bible check (no API key needed)
pnpm build
```

CI runs the same checks, applies migrations to a fresh Postgres, and builds the scraper worker image.

If you changed an agent prompt, the linter or a bible file, also **generate at least one bundle** and include the relevant output (or a before/after) in the PR description. Prompt changes are easy to get subtly wrong, and real output is the only real test.

## Conventions

- **TypeScript, strict.** No `any` unless there is no alternative; validate external input with zod.
- **Nothing channel-specific in code.** Names, hosts, hashtags, queries and brand terms belong in `bible/channel.md` or `bible/hosts/`. If you need a new knob, add it to the zod schema in `src/config/channel.ts` with a sensible default and document it in `docs/customizing.md`.
- **Optional integrations degrade gracefully.** A missing key should skip the feature or return clearly labeled mock data, never crash, and never store mock data as real.
- **Secure by default.** New routes go behind the auth middleware unless there is a strong reason; anything that calls the model gets a rate limit via `apiGuard`.
- **Database changes** go through Drizzle: edit `src/db/schema.ts`, then `pnpm db:generate` and commit the generated migration.
- **Prose** in bibles and docs: plain sentences, no em dashes (the linter's least favorite character).

## Commit and PR style

Small, focused PRs with a clear description of what and why. Reference the issue if there is one.

## Code of conduct

Participation is covered by our [Code of Conduct](CODE_OF_CONDUCT.md).

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
