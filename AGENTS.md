# AGENTS.md: update-day

Discord bot (TypeScript, discord.js, Puppeteer, Prisma/SQLite) that watches web pages and notifies
when a phrase disappears or appears or a selector's content changes. What it does, its commands,
environment variables and the dev setup are in `README.md`; release notes in `CHANGELOG.md`.

The production bot runs from the published image on the maintainer's server. Its deployment notes
(where it runs, which Discord application, backups, upgrade steps) are kept outside this public
repo, in the maintainer's fleet docs (`it-env/docs/machines/nas-ops.md`, the `update-day` row).

## Checks

`yarn check` (typecheck, lint, unit tests). CI (`.github/workflows/check.yml`) runs it on every push
to `main` and every pull request, plus a real-Chrome smoke test and a fresh-database migration
inside the built image. Dependabot patch updates merge only once that passes.

## Releases

- Bump `version` in `package.json`, add a `CHANGELOG.md` entry, then push `main` to the `release`
  branch. `ci.yaml` builds `ghcr.io/kounex/update-day:<version>` and creates the GitHub release.
  Every push to `release` (except README-only changes) rebuilds under the current version, so bump first.
- Dependabot patch refreshes release themselves (`dependabot-refresh.yml` → `refresh-release.yml`).
  That auto-release skips while `main` holds unreleased non-Dependabot commits that change more than
  CI or docs (`.github/`, `docs/`, any `*.md`; so editing this file doesn't pause it); those ship
  with the next normal release.
- Deployments pin an exact image version, never `latest`.

## Prisma

Prisma 7 (since 0.16.0): `schema.prisma` + `migrations/` at the root, CLI settings in
`prisma.config.ts` (`DATABASE_URL` from the environment; Prisma no longer reads `.env` itself).
`yarn prisma generate` writes the client to `src/generated/prisma` (gitignored, lint-ignored), which
the app imports as `../generated/prisma/client.js`. The app connects through the `better-sqlite3`
driver adapter in `src/utils/db.ts`; the adapter takes a plain file path, so URL parameters
(`?socket_timeout=...`) are stripped there. Left in, they'd become part of the file name and the bot
would open a new, empty database.

## TypeScript 7 (blocked upstream, checked 2026-12-22)

Don't merge the TypeScript 7 Dependabot PR on its own:

- `@typescript-eslint/*` crashes on it (`Cannot read properties of undefined (reading 'BarBarToken')`);
  its newest release (8.77.0) still only accepts TypeScript `<6.1.0`. We are on 7.x of it with
  ESLint 8, so the lint stack has to move first (typescript-eslint 8+, `eslint-config-xo*`, ESLint).
- `tsc` then wants an explicit `rootDir` (`./src`) in `tsconfig.json` (TS5011).

## Git

- Public repo `Kounex/update-day`. `main` is the working branch; `release` only receives pushes
  of `main` to publish.
- Not tracked: `.env` (local development only, from `.env.example`; use a separate dev
  application's token, never the production bot's), `data/` (local SQLite database), `dist/` and
  `node_modules/` (build output and dependencies).
