# Code style

The reference app is one Bun project. Keep the layers visible.

## TypeScript

- TypeScript 6 with `strict`, `noUncheckedIndexedAccess`, and `noImplicitOverride`.
- Use type annotations on public functions and service boundaries. Let local
  inference do the small work.
- Use `unknown` plus a Zod schema at a boundary. Do not use `any`.
- Use `type` for data shapes and `interface` for declaration merging or an
  object that a consumer may extend.
- Prefer small functions with one job.
- Use `async` for password hashing, mail, and HTTP work. SQLite calls are
  synchronous; keep them short.
- Use `Bun.password` for Argon2id and `Bun.CryptoHasher` for token hashes and
  CSRF signatures.
- Use `using` for a resource with a `close()` method when the lifetime is local.

## Layout

- `src/web/routes.tsx` and `src/web/components/` are the MPA.
- `src/api/routes.ts` is the JSON API; `src/api/schemas.ts` holds the Zod
  contracts used by the routes and OpenAPI document.
- `src/services/` is the shared business logic. No Hono `Context` imports in
  services.
- `src/db/queries/` is the Drizzle query layer. No SQL or Drizzle calls in
  routes or components.
- `src/db/schema.ts` is the schema. `drizzle/` is the only migration source.
  Do not use `drizzle-kit push` in production.
- `src/security/` holds CSRF, headers, rate limits, and token helpers.
- `src/db/index.ts` owns the SQLite connection and pragmas.

## Database

- Every task query includes `user_id`.
- Use Drizzle bound values, never string interpolation.
- Use `RETURNING` when the caller needs the changed row.
- Commit after a successful write. Use a transaction when two writes must agree.
- Tests use a temp database per test, not a shared file.
- Keep WAL on. Set `busy_timeout`. Keep writes short.

## Web

- Every state-changing form is a POST with a CSRF token.
- A successful POST returns 303 and a redirect.
- A validation failure returns 422 and the form with a message.
- Use Hono JSX components; never build HTML with string concatenation.
- The app works with JavaScript disabled.
- No inline script or inline style. The CSP is strict.
- Use Tailwind classes and the vendored `components/ui/` components. The
  components are server-rendered; do not add React or Radix.

## API

- Prefix with `/api/v1`.
- API tokens use `Authorization: Bearer ...`.
- Read endpoints require `todos:read`; writes require `todos:write`.
- Use 201 for create, 204 for delete, 401 for authentication, 403 for scope,
  404 for missing or foreign rows, 422 for validation.
- Keep the error envelope `{"error": {"code", "message"}}` stable.
- Response shapes are separate from domain and database models.

## Tests

- Service tests cover the rule once.
- Web and API tests cover their adapters.
- Cross-interface tests prove both adapters use the same service.
- Migration tests prove the schema applies and applies again.
- Security tests prove CSRF, scopes, ownership, and reset single use.
- No sleeps for rate limits or expiry; use a fake clock or a short TTL.
- Coverage must stay at 90% for functions and lines.
