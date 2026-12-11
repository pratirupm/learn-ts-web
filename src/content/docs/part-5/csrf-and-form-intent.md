---
title: CSRF and form intent
description: Pair a signed cookie with a hidden form token and compare both.
---

A browser sends cookies with a cross-site form post. The session cookie alone
does not prove the reader meant to submit this form. CSRF protection adds a
value the attacker cannot read from another site and cannot forge without the
secret.

## New words

| Word | Meaning |
| --- | --- |
| CSRF | cross-site request forgery |
| double submit | compare a cookie value with a form value |
| HMAC | a keyed signature that proves the value came from the server |
| timing-safe compare | compare secrets without leaking how many bytes matched |
| form intent | evidence that the current page sent the request |

## The token

A token is a random value, a dot, and an HMAC of that value. The cookie stores
the token; the form stores the same token. On POST, the server checks that the
two strings match and that the signature is valid.

<!-- verify: src/security/csrf.ts -->
```ts title="src/security/csrf.ts"
import { randomBytes, timingSafeEqual } from 'node:crypto';

function sign(raw: string, secret: string): string {
  return new Bun.CryptoHasher('sha256', secret).update(raw).digest('base64url');
}

export function createCsrfToken(secret: string): string {
  const raw = randomBytes(24).toString('base64url');
  return `${raw}.${sign(raw, secret)}`;
}

export function verifyCsrfToken(token: string | undefined, secret: string): boolean {
  if (!token) return false;
  const index = token.lastIndexOf('.');
  if (index <= 0 || index === token.length - 1) return false;
  const raw = token.slice(0, index);
  const given = token.slice(index + 1);
  const expected = sign(raw, secret);
  const givenBytes = Buffer.from(given);
  const expectedBytes = Buffer.from(expected);
  return givenBytes.length === expectedBytes.length && timingSafeEqual(givenBytes, expectedBytes);
}
```

The `timingSafeEqual` call avoids an early return on the first wrong byte. The
signature is checked before the form is trusted; matching a random string is not
enough.

## The middleware and the form

The CSRF middleware runs on page requests, issues a token if one is missing, and
places it on the context. The form renders it as a hidden input. The POST route
compares the cookie and the field and verifies the signature.

```console
$ bun test tests/csrf.test.ts
4 pass
0 fail
```

The tests post without a token, with a tampered token, with a valid token, and
with a task form missing the field. All four outcomes are visible.

## Why not only SameSite?

`SameSite=Lax` blocks many cross-site POSTs, but it is a browser default and a
shared-machine edge case. The token is a second lock. It also protects a form
opened in a tab for a long time: the token can expire independently of the
session.

The CSRF cookie is HttpOnly because the page script does not need it; the server
renders the form token. A stolen cookie is not enough without the matching form
value.

## If something went wrong

**Every form returns `403`**: the cookie jar dropped the CSRF cookie, or the
secret changed between issuing and checking. Keep the same secret for the life
of the app.

**The token works in one tab and not another**: the cookie was rotated by a
second tab. Reload the first form; the old token is no longer the pair.

## Save this step

```console
$ git add src/security/csrf.ts src/security/request.ts
$ git commit -m "Add signed CSRF tokens"
```

Next, a single-use link lets a reader recover an account.

Next: [password reset](/learn-ts-web/part-5/password-reset/).
