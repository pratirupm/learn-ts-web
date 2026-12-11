# todo-web

The reference app for _Bun + TypeScript Web with Tests_.

```console
$ bun install --frozen-lockfile
$ bun run db:migrate
$ bun run dev
```

The MPA runs at <http://127.0.0.1:3000/>. The API docs are at
<http://127.0.0.1:3000/api/docs>. The health route is `/health`.

## Checks

```console
$ bun run check       # typecheck, lint, CSS build, coverage, audit
$ bun run coverage    # 90% function and line gate
$ bun run db:generate # generate a Drizzle migration after a schema change
$ bun run db:migrate  # apply migrations
$ bun scripts/migrate-check.ts
$ bun scripts/worker-export-check.ts
$ bun scripts/cluster-check.ts
$ bun scripts/write-bench.ts
$ bun scripts/backup-check.ts
```

## Shape

- `src/web/` — server-rendered Hono JSX pages, forms, and middleware.
- `src/api/` — the bearer-token JSON API.
- `src/services/` — task, account, session, and token rules.
- `src/db/` — SQLite connection, Drizzle schema, queries, migrations.
- `deploy/` — Containerfile, Compose, Caddy, backup/restore, systemd, CI examples.
- `src/security/` — CSRF, headers, rate limits, token hashing.
- `components/ui/` — vendored shadcn-style Hono JSX components.
- `styles/shadcn/` — the preset theme and Tailwind layer.
- `drizzle/` — generated SQL migrations and snapshots.
- `tests/` — service, web, API, migration, and security tests.

No React, no Radix runtime, no client framework. The app works with JavaScript
disabled; the local script only enhances the theme switch, password reveal, and
token copy.
