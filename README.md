# Bun + TypeScript Web with Tests

One Bun todo app, built one failing test at a time. It starts as a single-user
list and grows into an authenticated app with a server-rendered MPA, a
bearer-token JSON API, database migrations, and a production deployment.

The book is live at <https://pratirupm.github.io/learn-ts-web/>. The reference
app image is published at `ghcr.io/pratirupm/learn-ts-web:v0.1.2`. The book is
44 chapters in eight parts: TypeScript from zero, the app core, the
MPA, the full todo loop, accounts, security, the API, and production.

## Status

The book is written:

- 44 chapters in eight parts, from TypeScript basics through the MPA, accounts,
  security, the JSON API, and production;
- 7 start pages and 16 appendices;
- 68 pages and about 23,000 prose words;
- 64 quoted code blocks checked against 32 source snapshots;
- two behavior snapshots and a concept-order check;
- 47 reference-app tests, a 90% coverage gate, and a production stack with
  container, Compose, migration, cluster, and backup checks.

The book is deployed to GitHub Pages. The site and app checks run locally and in
the workflows in `.github/workflows/`.

## The site

```console
$ bun install
$ bun dev
```

The dev server runs at <http://localhost:4321/learn-ts-web/>.

## The app

```console
$ cd reference/todo-web
$ bun install --frozen-lockfile
$ bun run db:migrate
$ bun run dev
```

The MPA is at <http://127.0.0.1:3000/>. The API docs are at
<http://127.0.0.1:3000/api/docs>. The health route is at
<http://127.0.0.1:3000/health>.

## Checks

```console
$ bun run lint               # house style
$ bun run stats              # prose word counts
$ bun run source-checkpoints # page snapshots are current
$ bun run verify             # quoted code matches each page snapshot
$ bun run concepts           # TypeScript and Bun terms introduced in order
$ bun run checkpoints        # behavior snapshots: fail on previous, pass on own
$ bun run check              # Astro check, lint, snapshots, verify, behavior, concepts, primer, stats
$ bun run app:check          # format, types, tests, coverage, audit
$ bun run primer:check       # Part 1 project types and tests
$ bun run app:migrate-check  # apply migrations twice to a temp database
$ bun run app:cluster-check # two Bun workers, one port, shared SQLite
$ bun run app:write-bench   # local write throughput: 1 vs 2 processes
$ bun run app:container-check # build, migrate, run, health
$ bun run app:compose-check   # app + Caddy, HTTPS health, redacted reset log
$ bun run app:backup-check    # back up and inspect a task
$ bun run build              # production site
$ bun run links              # internal links in the built site
```

The reference app has service, web, API, migration, security, and
cross-interface tests. Coverage is gated at 90% for functions and lines.

The worker and process spikes are also runnable:

```console
$ cd reference/todo-web
$ bun scripts/worker-export-check.ts
$ WEB_CONCURRENCY=2 PORT=3210 bun src/cluster.ts
```

`src/cluster.ts` uses Linux `SO_REUSEPORT`; macOS and Windows ignore the flag.
The app's SQLite file is shared through WAL, so reads and writes work across the
worker processes. Writes still serialize behind SQLite's write lock.

## Layout

```text
src/content/docs/           the book pages
src/styles/                 book fonts and theme
public/fonts/               0xProto woff2 files and OFL license
public/                     small progressive scripts, favicon, screenshots
scripts/                    prose lint, stats, links, verify, concepts, snapshots, behavior
reference/todo-web/         the one tested app: MPA, API, migrations, tests
reference/todo-web/deploy/  production image, Compose, Caddy, backups, CI examples
reference/first-typescript/ the Part 1 scratch project and its tests
reference/checkpoints/      behavior snapshots and per-page source snapshots
.github/workflows/          book deploy and reference-app checks
STYLE.md                    house style for every page
CODE-STYLE.md               TypeScript, Hono, Drizzle, and SQLite conventions
SECURITY.md                 threat model and controls
TESTING.md                  test layers and fixtures
OPERATIONS.md               runbook for the app
PERFORMANCE.md              budgets and measurements
VERIFICATION.md             toolchain and results
```

## Stack

Bun 1.4.5, TypeScript 6.0.3, Hono 5.0.1, Zod 4.6.7, Drizzle ORM 0.45.4,
Drizzle Kit 0.31.11, SQLite through `bun:sqlite`, Tailwind 4.3.5, OpenAPI and
self-hosted Swagger UI, and shadcn-style components rendered with Hono JSX. The app has no React, no Radix
runtime, and no client framework. The book site is Astro and Starlight.

The reference app uses custom auth and custom scoped API tokens. Better Auth and
Turso are teaching comparisons, not dependencies.
