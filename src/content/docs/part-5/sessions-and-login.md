---
title: Sessions and login
description: Store a hash of an opaque session token and send it in a cookie.
---

A session is a server-side record of a signed-in browser. The browser gets an
opaque random token in an HttpOnly cookie. The database stores only a hash of the
token, so a database copy does not hand over live sessions. The row has an
expiry and an owner.

## New words

| Word | Meaning |
| --- | --- |
| opaque token | a random value with no readable meaning |
| session | a server-side record tied to a cookie |
| HttpOnly | a cookie the page script cannot read |
| SameSite | a cookie rule that limits cross-site sending |
| TTL | how long a value stays valid |

## The behavior

Login checks the password, deletes the old session, creates a new one, and sets
the cookie. Every request hashes the cookie value and looks up a live session. A
missing or expired session means no user.

<!-- verify: src/services/sessions.ts -->
```ts title="src/services/sessions.ts"
export class SessionService {
  constructor(
    private readonly database: AppDatabase,
    private readonly settings: Settings,
    private readonly now: () => number = () => Date.now(),
  ) {}

  create(userId: number): string {
    const raw = randomToken('sess_');
    const createdAt = nowSeconds(this.now());
    insertSession(this.database.db, {
      userId,
      tokenHash: hashToken(raw),
      expiresAt: createdAt + this.settings.sessionTtl,
      createdAt,
    });
    return raw;
  }

  getUser(raw: string | undefined): { session: Session; user: User } | null {
    if (!raw) return null;
    return findSessionUser(this.database.db, hashToken(raw), nowSeconds(this.now()));
  }

  delete(raw: string | undefined): void {
    if (!raw) return;
    deleteSession(this.database.db, hashToken(raw));
  }

  deleteForUser(userId: number): void {
    deleteSessionsForUser(this.database.db, userId);
  }
}
```

The raw token exists only in the cookie and in the response that creates it. The
database row has a hash, an expiry, and the owner id. A login replaces the old
session so a second device does not silently share the first cookie.

## The cookie

The route sets the cookie with `HttpOnly`, `SameSite=Lax`, `Secure` when the app
is in production, and the session TTL. The test client uses a cookie jar,
like a browser.

```console
$ bun test tests/auth.test.ts
5 pass
0 fail
```

The logout test deletes the cookie and the row. A later GET of `/tasks` redirects
to login because the session lookup returns `null`.

## Rotation and expiry

A session token is not a password; it can be random and long. Hashing it with
SHA-256 is enough because the value is not guessable. Rotating on login limits a
stolen cookie's lifetime. Expiring the row limits it again.

The app does not use a JWT for the browser session. A JWT would need a revocation
list for logout, and the database is already there. The opaque token is smaller
and easier to explain.

## If something went wrong

**The browser is signed out on every request**: the cookie `Secure` flag is on
over HTTP, or the cookie path is wrong. Check the browser's Cookie panel.

**`getUser` returns a user after logout**: the delete used a different token than
the lookup, or the cookie was not cleared. Hash and compare the same value.

## Save this step

```console
$ git add src/services/sessions.ts src/web/routes.tsx
$ git commit -m "Create and read hashed sessions"
```

Next, a signed token on each form blocks cross-site writes.

Next: [CSRF and form intent](/learn-ts-web/part-5/csrf-and-form-intent/).
