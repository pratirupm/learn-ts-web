# Operations

The app is a single Bun process backed by one SQLite file. It is small on
purpose; the production part of the book adds the container, proxy, and deploy
pipeline.

## Run

```console
$ bun install --frozen-lockfile
$ bun run db:migrate
$ bun run start
```

The app reads `.env` through Bun. Copy `.env.example` and change the secret,
database path, and base URL.

## Configuration

| Variable | Meaning |
|---|---|
| `APP_ENV` | `development`, `test`, or `production` |
| `PORT` | HTTP port |
| `DATABASE_PATH` | SQLite file |
| `SECRET_KEY` | CSRF and cookie signing secret, at least 32 bytes |
| `BASE_URL` | Public origin |
| `SECURE_COOKIES` | `true` in HTTPS deployments |
| `TRUST_PROXY` | Read `X-Forwarded-For` when behind Caddy |
| `SESSION_TTL` | Session lifetime in seconds |
| `RESET_TTL` | Reset link lifetime in seconds |
| `ARGON2_MEMORY_COST` | Argon2 memory cost in KiB |
| `ARGON2_TIME_COST` | Argon2 iterations |
| `LOG_FORMAT` | `text` or `json` |
| `LOG_LEVEL` | `debug`, `info`, `warn`, `error`, or `silent` |

## Database

SQLite runs in WAL mode with foreign keys on and a five-second busy timeout.
The `todos.db-wal` and `todos.db-shm` files are part of the live database while
the app is running. Do not copy only the main file while the app is writing.

Migrations are forward-only. Apply them before starting a new app version:

```console
$ bun run db:migrate
```

`bun run app:migrate-check` applies the migrations to a temp database twice and
checks the tables and indexes.

## Health and logs

`GET /health` returns `ok` without touching the database. Every response carries
`X-Request-ID`. In production set `LOG_FORMAT=json`; the request log includes the
request id, method, path, status, duration, and user id when known.

## Multiple processes

`src/cluster.ts` starts one Bun process per core on Linux:

```console
$ WEB_CONCURRENCY=4 PORT=3000 bun src/cluster.ts
```

Each process opens its own SQLite connection. WAL lets readers proceed while one
writer holds the write lock. Writers queue and retry with the busy timeout. For
this app, the write rate is low; the production chapter measures where the
single writer starts to matter.

## Backups

Use SQLite's online backup command or `VACUUM INTO` from a Bun script. Stop the
app for a cold copy. Verify a restore on a copy before trusting a backup.

## Deploy

The deploy files live in `reference/todo-web/deploy/`.

```console
$ bun run app:container-check  # build, migrate, run, health
$ bun run app:compose-check    # app + Caddy, HTTPS health, redacted reset log
$ bun run app:backup-check     # back up and inspect a task
```

The image runs as the unprivileged `bun` user. The one-off backup container runs
as root only so it can write a host backup directory. The app's `/health` route
and JSON logs are shaped for Caddy and container health checks.

## API docs

`/api/openapi.json` is the generated OpenAPI document. `/api/docs` serves
self-hosted Swagger UI assets. The docs page has a scoped CSP that allows the
Swagger UI bundle to use inline style but still requires local scripts.
