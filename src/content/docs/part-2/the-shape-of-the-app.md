---
title: The shape of the app
description: Settings, services, middleware, and one app factory.
---

The app needs one place where the database, settings, services, and routes are
wired together. Tests call that place with temporary settings. Production calls
the same place with environment settings. The object it returns is the app.

## New words

| Word | Meaning |
|---|---|
| app factory | a function that builds an app from settings |
| middleware | code that runs before or after a request handler |
| context | the request-scoped values a handler can read |
| environment variable | configuration supplied by the process |
| dependency injection | passing collaborators into code instead of creating them inside |

## Settings

Environment values are strings. Zod turns them into typed values once, at
startup, so the rest of the app does not parse `process.env`.

```ts
const settings = loadSettings();
const app = createApp(settings);
```

The test helper calls `makeSettings` with a temporary database path and a low
Argon2 cost. Production reads `.env` through Bun. A missing secret fails at
startup, not on the first login.

## The factory

`createApp` opens the database, builds the services, and registers middleware.
It returns the Hono app and a `close` function. A test can close the database
without touching a global.

<!-- verify: src/context.ts -->
```ts title="src/context.ts"
export type AppEnv = {
  Variables: {
    requestId: string;
    settings: Settings;
    db: AppDatabase;
    services: AppServices;
    user: User | null;
    csrfToken: string;
    apiUser: User;
    apiToken: ApiToken;
  };
};
```

The `Variables` type is the contract for `c.get` and `c.set`. A route that asks
for `c.get('user')` gets `User | null`; a route that forgets to set it fails the
type check or reads `undefined`.

## Middleware order

The app registers request id, security headers, context, static files, CSRF, and
the current user in that order. The order matters. A static file does not need a
session lookup. A health check does not need a CSRF cookie. A page that renders a
form does need both a user and a token.

```ts
app.use('*', requestId());
app.use('*', securityHeaders());
app.use('*', context);
app.get('/health', (c) => c.text('ok'));
app.use('/static/*', serveStatic({ root: './src/static' }));
app.use('*', csrf());
app.use('*', currentUser);
```

The exact file registers these on one Hono instance. The important idea is that
the request passes through a known sequence, and a later middleware can rely on
what an earlier one set.

## The behavior

A test builds the app with a temporary database and asks for `/health`. It also
checks the request id and the security header. This is the first test that
crosses the HTTP boundary without opening a port.

<!-- verify: tests/smoke.test.ts -->
```ts title="tests/smoke.test.ts"
test('health answers ok and sets a request id', async () => {
  const response = await context.client.get('/health');
  expect(response.status).toBe(200);
  expect(await response.text()).toBe('ok');
  expect(response.headers.get('x-request-id')).toBeTruthy();
});
```

Run the smoke test:

```console
$ bun test tests/smoke.test.ts
2 pass
0 fail
```

The factory builds a complete app in one call.

## Why a factory?

A module-level app is built at import time. It is hard to give a test a temporary
database or a different secret. The factory takes settings and returns a fresh
app. Each test gets its own state, and production gets the environment it was
started with.

The factory also keeps the startup order visible: settings, database, security,
mailer, routes. A reader can see the pieces without following imports.

## If something went wrong

**`Invalid environment: SECRET_KEY`**: the secret is shorter than 32 characters.
Set a longer value in `.env` or in the test settings.

**A test sees data from another test**: the factory is not creating a new
database, or the helper is reusing a file. Give each test a temp path.

## Save this step

```console
$ git add src/app.tsx src/config.ts
$ git commit -m "Build the app factory"
```

Next, the server answers on a real port.

Next: [a server that answers](/learn-ts-web/part-3/a-server-that-answers/).
