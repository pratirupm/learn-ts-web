---
title: A security review
description: Walk the threats, check the tests, and keep the response shape stable.
---

A security review is a list of questions with evidence. It is not a feeling that
the code looks safe. This page walks the main threats in the app and points at
the test or control that answers each one.

## New words

| Word | Meaning |
| --- | --- |
| threat model | the assets, attackers, and paths that matter |
| control | a change that reduces a risk |
| attack surface | the places an attacker can send input |
| least privilege | give a process only the access it needs |
| evidence | a test or measurement that shows the control works |

## The checklist

| Threat | Control | Evidence |
| --- | --- | --- |
| Password theft | Argon2id, no password logs | `tests/auth.test.ts` |
| Session theft | opaque hashed token, HttpOnly, Secure | session test |
| CSRF | signed double-submit token | `tests/csrf.test.ts` |
| Reset reuse | `usedAt`, expiry, session revoke | reset test |
| Cross-user tasks | owner filter in every query | web task test |
| Token overreach | scopes on every API method | API test |
| XSS | JSX escaping, strict CSP | HTML and header tests |
| Clickjacking | frame headers | security test |
| Enumeration | generic reset response, 404 for foreign rows | reset and task tests |
| Rate abuse | fixed window for auth forms | rate limit test |
| SQL injection | Drizzle bound values | query tests |
| Dependency risk | `bun audit` with one documented exception | CI |

No row is empty. A review that says “we use HTTPS” without a test or a deploy
check is a wish, not evidence.

## The API boundary

The API uses a bearer token, so CSRF does not apply. It uses the same ownership
service, so the task scope is shared. The API returns a stable error envelope:

```json
{ "error": { "code": "forbidden", "message": "This token needs the todos:write permission." } }
```

The status codes are part of the contract: `401` for authentication, `403` for a
scope, `404` for a foreign or missing row, `422` for a bad body, `429` for a rate
limit. A client can decide what to do from the status and the code.

## The password reset path

The reset request always answers the same page. The mailer gets a link only when
the account exists. The token is single use, expires, and revokes sessions. The
test opens the link after a reset and expects `400`.

## The deployment edge

The container runs as the `bun` user, not root. The database lives on a volume
owned by that user. The backup container runs as root only to write the host
backup directory. Caddy adds HSTS and redacts reset tokens from its request log.

The app's audit ignores a moderate esbuild advisory in Drizzle Kit's development
dependency. It is documented in `SECURITY.md` and is not in the runtime image.

## If something went wrong

**A test proves the happy path only**: add the opposite case. A missing token, a
foreign row, a reused link, and a read-only token are the useful tests.

**The review finds a gap**: write the failing test before the fix. The test is
the evidence that the gap is closed.

## Save this step

No new app code. Save the review and keep the suite green.

Next, the JSON API exposes the same services to scripts.

Next: [JSON from the same services](/learn-ts-web/part-7/json-from-the-same-services/).
