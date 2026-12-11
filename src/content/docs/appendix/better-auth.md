---
title: Better Auth
description: A production auth library, what it replaces, and what it hides.
---

The book builds auth from scratch so the primitives are visible. A production
app may prefer a library. Better Auth is one option: it provides email and
password auth, sessions, verification, reset, rate limits, OAuth, passkeys, and
API keys with a Drizzle adapter.

## What it replaces

- The user, session, account, verification, and API key tables.
- Password hashing and session token storage.
- Signup, login, logout, and reset endpoints.
- Cookie handling and trusted-origin checks.
- Some rate limiting and key management.

The app would keep its task ownership, authorization, CSRF for its own forms,
headers, and the task API — or move the API keys to the library's plugin.

## Hono mount

```ts
app.all('/api/auth/*', (c) => auth.handler(c.req.raw));
```

The client or a server-side call uses the library. An MPA calls `auth.api` on the
server and forwards the `Set-Cookie` headers; it does not need a browser client.

## What it hides

A library is a large dependency with its own schema and release cycle. The book's
Part 5 teaches why a session is hashed, why a reset link is single use, and why
ownership is checked in the query. Those lessons do not disappear because a
library moves the code.

## When to choose it

Choose the library when auth is not the product and the team can review its
configuration, schema, and upgrade path. Build it yourself when the exercise is
the point, or when the app needs a shape the library does not support.

The reference app keeps the custom path. The library remains a production
shortcut, not a hidden dependency.
