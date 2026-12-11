---
title: Logging and operations
description: Request ids, JSON logs, health, backups, and the on-call questions.
---

Operations is the work of keeping the app alive after the deploy. The app gives
an operator a health route, a request id, structured logs, a migration command,
and a backup script.

## The first questions

When a page fails, ask:

1. Is the process healthy? `GET /health`.
2. What is the request id in the browser response?
3. What log line has that id?
4. Did the database migrate?
5. Is the volume writable and backed up?

The request id appears in `X-Request-ID` and in the JSON log. A support message
with the id can find the exact request.

## Log shape

```json
{"level":"info","message":"request","request_id":"...","method":"GET","path":"/tasks","status":200,"duration_ms":4.2,"user_id":1}
```

Log the status and duration, not the form body. Redact reset paths in the proxy
log. Keep the level at `info` in production; use `debug` only while diagnosing.

## Health

`/health` answers `ok` without a database query. It answers whether the process
is alive, not whether every feature works. A container healthcheck and Caddy use
the same route.

## Deploy and rollback

Run migrations before the app. Back up the volume before a schema change. Keep
the previous image tag. If health fails, start the previous tag and restore the
backup only after stopping the app.

## Backups

A daily backup is the minimum. Keep a copy off the host. Open a backup with
SQLite and count a table; an unopened backup is a hope.

## Security operations

Run `bun audit`. Read the advisory, not only the exit code. Keep the secret in
the host environment, not in Git. Rotate a session secret only with a plan for
signing everyone out.
