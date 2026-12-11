---
title: A server that answers
description: Start Bun.serve, answer health, and put a request id on every response.
---

The database and the services exist. Now the app needs an HTTP front door. Bun
ships a server, so there is no separate Uvicorn or Node server to install. The
entry point builds the app factory and hands its `fetch` function to
`Bun.serve`.

## New words

| Word | Meaning |
|---|---|
| `Bun.serve` | Bun's HTTP server |
| fetch handler | a function that receives a request and returns a response |
| port | the number a client connects to |
| health route | a tiny URL that says the process is alive |
| graceful shutdown | stop accepting work and close resources |

## The behavior

`GET /health` answers `ok` without touching the database. The response carries a
request id so a log line and a browser response can be matched. The app starts
on the configured port.

The entry point is short:

<!-- verify: src/main.ts -->
```ts title="src/main.ts"
import { createApp } from './app';
import { loadSettings } from './config';

const settings = loadSettings();
const app = createApp(settings);
const server = Bun.serve({
  port: settings.port,
  fetch: app.app.fetch,
});

console.log(`Todo app listening on ${settings.baseUrl} (Bun ${Bun.version}, pid ${process.pid})`);

const shutdown = () => {
  server.stop();
  app.close();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
```

`Bun.serve` receives the fetch function from the Hono app. The app factory has
already opened the database and built the services. The shutdown handler stops
the socket and closes SQLite.

## Run it

```console
$ bun run db:migrate
$ bun run dev
Todo app listening on http://127.0.0.1:3000 (Bun 1.4.5, pid 12345)
```

Open another terminal and ask the server:

```console
$ curl -i http://127.0.0.1:3000/health
HTTP/1.1 200 OK
x-request-id: 2b1f...
content-type: text/plain; charset=UTF-8
ok
```

The `x-request-id` header is added by middleware before the route runs. If the
process dies, the health request fails; that is what a container health check
watches.

## Test without a port

The test client calls `app.request` in process. It does not need a free port or a
second terminal.

```console
$ bun test tests/smoke.test.ts
2 pass
0 fail
```

The test checks the status, the body, and the request id. The route is the same
code the server runs; the only difference is the transport.

## If something went wrong

**`EADDRINUSE`**: another process owns the port. Stop it or set `PORT` to a free
number.

**`fetch is not a function`**: `createApp` returned the app object without the
inner Hono instance, or the entry point passed the wrong property. Check the
factory's return shape.

## Save this step

```console
$ git add src/main.ts
$ git commit -m "Serve the app with Bun.serve"
```

Next, the server renders HTML from TypeScript components.

Next: [a server-rendered design system](/learn-ts-web/part-3/a-server-rendered-design-system/).
