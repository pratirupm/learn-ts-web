# Security

The reference app starts from the Python book's threat model and keeps the same
controls, rebuilt for Bun.

## Assets and threats

- **Accounts:** email takeover, credential stuffing, weak passwords, signup
  abuse, account enumeration.
- **Sessions:** stolen cookies, fixation, replay, logout that does not revoke.
- **Forms:** cross-site request forgery, open redirects, tampered hidden fields.
- **Reset links:** reuse, expiry bypass, tokens in logs or Referer headers.
- **Tasks:** one user reading or changing another user's rows.
- **API tokens:** leaked tokens, missing scopes, revoked tokens that still work,
  tokens stored in plaintext.
- **Browser edge:** XSS, clickjacking, MIME sniffing, weak CSP, insecure cookies.
- **Database:** SQL injection, unsafe migrations, a database file with broad
  permissions.

## Controls

- **Passwords:** Argon2id through `Bun.password`. Tests use a smaller memory and
  time cost; development and production use the defaults from the environment.
- **Sessions:** opaque 32-byte tokens. Only the SHA-256 hash is stored. Cookies
  are `HttpOnly`, `SameSite=Lax`, `Secure` in production, and expire after the
  configured TTL.
- **CSRF:** an HMAC-signed double-submit token. Every state-changing form is a
  POST with the hidden token. The server checks the cookie, the form value, and
  the signature.
- **Password reset:** a single-use random token, stored hashed, with an expiry.
  Resetting marks the token used, deletes other reset rows, and revokes all
  sessions for the user. The request page says “if that address is registered”
  so it does not reveal which emails exist.
- **API tokens:** a random `todo_...` token, shown once. Only the SHA-256 hash is
  stored. Scopes are `todos:read` and `todos:write`. Revocation is a timestamp;
  every API request checks it. The API returns `401` for a missing or invalid
  token, `403` for a missing scope, and `429` when a limit is hit.
- **Authorization:** every task query includes `user_id`. A foreign row is a
  `404`, not a `403`, so the API does not reveal which ids exist.
- **Rate limits:** signup, login, and reset have small fixed windows. The limiter
  takes an injected clock so tests do not sleep.
- **Browser edge:** a strict CSP (`default-src 'self'`), `X-Content-Type-Options`,
  `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and HSTS in
  production. No inline scripts or styles. Scripts are external files under
  `/static/`.
- **API docs:** Swagger UI is self-hosted under `/static/swagger`. Its docs page
  has a scoped CSP that allows inline style for the UI but still requires local
  scripts.
- **SQL:** Drizzle bound values. No string-built SQL.
- **Static files:** Hono's `serveStatic` from `@hono/bun`; no hand-written path
  joins for user input.

## Dependency audit

`bun audit` runs in `bun run app:check`. One advisory is ignored:

- `GHSA-67mh-4wv8-2f99`, a moderate esbuild issue pulled in by
  `drizzle-kit`'s legacy `@esbuild-kit/core-utils` dependency. It is a
  development-only tool, not part of the runtime image. The ignore is explicit
  in the `audit` script and should be removed when Drizzle Kit updates the
  package.

## Reporting

This is a book's reference app. If you find a security problem in the code,
open a private security advisory on the repository rather than a public issue.
