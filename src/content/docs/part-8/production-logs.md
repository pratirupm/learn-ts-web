---
title: Production logs
description: One JSON line per request, with a request id and no secrets.
---

A log is a record for the person who is not sitting at the browser. In
production the app writes one JSON object per request. A request id ties the
browser response to the server line. The log says what happened, not what the
user typed.

## New words

| Word | Meaning |
| --- | --- |
| structured log | a log line with named fields instead of a sentence |
| log level | a threshold for how much detail to write |
| request id | a unique value for one request |
| redaction | removing a secret before it is written |
| correlation | matching events with the same id |

## The logger

`createLogger` takes the settings and returns four methods. The text format is
for a terminal; the JSON format is for a log collector.

<!-- verify: src/log.ts -->
```ts title="src/log.ts"
export function createLogger(settings: Settings): Logger {
  const threshold = order[settings.logLevel];
  const write = (level: Exclude<LogLevel, 'silent'>, message: string, fields = {}) => {
    if (order[level] < threshold) return;
    if (settings.logFormat === 'json') {
      console.log(JSON.stringify({ level, message, time: new Date().toISOString(), ...fields }));
      return;
    }
    const suffix = Object.keys(fields).length ? ` ${JSON.stringify(fields)}` : '';
    console.log(`[${level}] ${message}${suffix}`);
  };
  return {
    debug: (message, fields) => write('debug', message, fields),
    info: (message, fields) => write('info', message, fields),
    warn: (message, fields) => write('warn', message, fields),
    error: (message, fields) => write('error', message, fields),
  };
}
```

The request middleware logs the method, path, status, duration, request id, and
user id when known. A password, session token, reset token, or API token never
goes into those fields.

## What a line looks like

```json
{"level":"info","message":"request","time":"2026-12-11T13:00:00.000Z","request_id":"4b9...","method":"GET","path":"/tasks","status":200,"duration_ms":4.2,"user_id":1}
```

A log collector can group by `status`, find slow requests by `duration_ms`, and
follow one request by `request_id`. The browser response carries the same id in
`X-Request-ID`, so a screenshot or a support message can point at the line.

## Levels and secrets

`LOG_LEVEL=info` hides debug lines. `LOG_LEVEL=silent` is for tests; the app
factory accepts a logger, so a test can capture output instead of filling the
terminal. Production uses `LOG_FORMAT=json` and `LOG_LEVEL=info`.

Caddy logs the request URI. A reset link contains a token in the path, so the
Caddyfile filters `/reset-password/...` to `/reset-password/[redacted]`. The
app's own request log records only the path, not the query body.

## Test the logger

```console
$ bun test tests/log.test.ts
3 pass
0 fail
```

The tests check the threshold, the JSON fields, and the silent mode. A log line
that includes a password would fail a review, not a unit test; keep that rule in
the code review.

## If something went wrong

**Every line is text in production**: `LOG_FORMAT` is still `text`. Set it to
`json` in the deploy environment.

**A reset token appears in Caddy's log**: the Caddyfile filter is missing or the
format changed. Redact the path before the log line is written.

## Save this step

```console
$ git add src/log.ts
$ git commit -m "Add structured request logs"
```

Next, the deployed database needs the same migration history as the app.

Next: [migrate the deployed database](/learn-ts-web/part-8/migrate-the-deployed-database/).
