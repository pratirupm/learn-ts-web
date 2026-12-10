# Testing

The app uses `bun:test`. Tests are fast, in process, and isolated.

## Layers

- **Service tests** call `TaskService`, `AuthService`, `SessionService`, and
  `TokenService` directly. They cover the rule once.
- **Web tests** call the Hono app with `app.request` and a cookie jar. They cover
  forms, redirects, CSRF, sessions, and rendered HTML.
- **API tests** call the same app with a bearer token. They cover scopes, status
  codes, and the error envelope.
- **Security tests** cover CSRF, ownership, reset reuse, read-only tokens, and
  rate limits.
- **Migration tests** apply the migrations to a temp database and apply them
  again.
- **Cross-interface tests** prove the web page and API see the same task.

## Fixtures

`tests/helpers.ts` creates a temp directory and database per test, applies the
migrations, creates the app with a `FakeMailer`, and returns a `TestClient`.

The `TestClient`:

- stores cookies from `Set-Cookie`;
- sends the cookie jar on each request;
- extracts the CSRF token from a rendered page;
- provides `signup`, `login`, `get`, `postForm`, and `postJson` helpers.

The app factory accepts an injected clock and rate limiter. A test can advance
the clock instead of sleeping.

## Commands

```console
$ bun test
$ bun run coverage
```

`bun run coverage` runs the suite with coverage and fails below 90% for
functions or lines.

## Rules

- One behavior per test.
- Assert the response status and the user-visible result.
- Test cross-user access; never rely on the UI hiding a row.
- Do not use sleeps. Inject a clock.
- Do not share a database file between tests.
- Keep the app's entry points (`main.ts`, `cluster.ts`) out of coverage; test
  the factory and the routes instead.
