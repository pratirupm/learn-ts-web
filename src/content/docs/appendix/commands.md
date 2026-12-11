---
title: Commands
description: The Bun, Drizzle, test, and container commands used in the book.
---

This page is a reference for the commands the book repeats. Run them from the
project folder unless the table says otherwise.

## Bun

| Command | What it does |
|---|---|
| `bun init` | create a project |
| `bun install` | install from `package.json` |
| `bun install --frozen-lockfile` | install exactly the lockfile versions |
| `bun add hono zod` | add runtime dependencies |
| `bun add --dev typescript` | add a development dependency |
| `bun test` | run the tests |
| `bun test tests/api.test.ts` | run one test file |
| `bun run coverage` | run tests with the coverage gate |
| `bun run dev` | start the app and CSS watcher |
| `bun run start` | build CSS and start the app |
| `bun run typecheck` | run `tsc --noEmit` |
| `bun run lint` | run Biome |
| `bun run audit` | check dependencies for advisories |

The app's `package.json` has the exact script names. Use `bun run` for a script;
use `bun test` for the built-in test runner.

## Drizzle

| Command | What it does |
|---|---|
| `bun run db:generate` | generate SQL from a schema change |
| `bun run db:migrate` | apply pending migrations |
| `bun run app:migrate-check` | apply all migrations twice to a temp database |

The generated SQL lives in `drizzle/`. Commit it with the schema change.

## Containers

| Command | What it does |
|---|---|
| `bun run app:image` | build the app image |
| `bun run app:container-check` | build, migrate, run, and poll health |
| `bun run app:compose-check` | start the app and Caddy, then poll HTTPS |
| `bun run app:backup-check` | back up and restore a temp database |
| `podman logs todo-web` | read the container log |
| `podman volume ls` | list volumes |

The checks remove the containers and volumes they create. The deploy scripts
use the host's Podman and Compose.

## HTTP

| Command | What it does |
|---|---|
| `curl -i URL` | show status, headers, and body |
| `curl -c jar -b jar URL` | store and send cookies |
| `curl -X POST --data-urlencode` | send a form field |

The cookie jar is the part that makes a signed-in flow work from the terminal.
Keep the same jar for the GET and the POST.
