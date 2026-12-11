---
title: Hardening the browser edge
description: Send a strict CSP, safe cookie flags, and a small request limit.
---

A web app has an edge the browser can enforce: headers that block framing,
sniffing, and most script injection. The app also has a small rate limiter for
signup, login, and reset. The goal is not a perfect defense; it is a set of
defaults that make the common attacks harder.

## New words

| Word | Meaning |
| --- | --- |
| CSP | Content-Security-Policy, a list of allowed sources |
| HSTS | tell the browser to use HTTPS for this host |
| clickjacking | framing a site to trick a click |
| MIME sniffing | guessing a type instead of using the declared one |
| rate limit | a cap on attempts in a time window |

## The headers

The middleware sets the headers after the response is produced. The CSP allows
local scripts and styles, local fonts, and data images. The docs page has its own
scoped policy because Swagger UI needs inline styles.

<!-- verify: src/security/headers.ts -->
```ts title="src/security/headers.ts"
export function securityHeaders(): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    await next();
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('X-Frame-Options', 'DENY');
    c.header('Referrer-Policy', 'same-origin');
    c.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (!c.res.headers.has('Content-Security-Policy')) {
      c.header(
        'Content-Security-Policy',
        "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'self'",
      );
    }
    if (c.get('settings').appEnv === 'production') {
      c.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
  };
}
```

`frame-ancestors 'none'` and `X-Frame-Options: DENY` block framing. `nosniff`
stops the browser from treating a text file as a script. HSTS is only added in
production, where HTTPS is real.

## Cookies

The session cookie is HttpOnly, SameSite=Lax, and Secure in production. Those
flags keep script from reading the token and limit cross-site sending. The CSRF
cookie is also HttpOnly; the server renders the form value.

## Rate limits

The limiter is a small in-memory window per key. The key includes the client
address and the action. Tests inject a clock, so a test does not sleep.

```ts
if (!limiter.allow(`login:${clientKey(c)}`, 5, 60)) {
  return renderError(c, 429, 'Too many login attempts. Wait a minute and try again.');
}
```

The limit is not shared between processes in the cluster. A real deployment with
several processes would use a shared store. The app is single-process by default;
the chapter on using every core explains the trade.

## Test the edge

```console
$ bun test tests/security.test.ts
3 pass
0 fail
```

The security tests cover the CSP, the request id, and the CSRF helper. The CSRF
tests cover missing and tampered tokens. The API test covers scopes.

## If something went wrong

**The page is blank with a CSP error**: an inline script or a remote source is
blocked. Move the script to `/static/` or add the exact origin to the policy.

**Login is locked out during tests**: the limiter kept state between tests. Build
a fresh app for each test, or inject a clock and reset the limiter.

## Save this step

```console
$ git add src/security/headers.ts src/security/rate-limit.ts
$ git commit -m "Add security headers and rate limits"
```

Next, read the app as an attacker and write the checks that matter.

Next: [a security review](/learn-ts-web/part-6/a-security-review/).
