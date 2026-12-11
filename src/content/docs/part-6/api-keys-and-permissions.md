---
title: API keys and permissions
description: Issue a hashed bearer token with read or read-write scope.
---

A browser uses a session cookie. A script uses an API token. The two paths share
the same task service but have different authentication. The token is random,
shown once, stored as a hash, and limited by a scope. A read-only token can list
tasks; a read-write token can create, update, and delete them.

## New words

| Word | Meaning |
| --- | --- |
| bearer token | a token sent in the `Authorization` header |
| scope | a permission such as `todos:read` |
| hash at rest | store a fingerprint, not the raw secret |
| revoke | make a token stop working |
| last used | the last time the token authenticated a request |

## The token service

The raw token starts with `todo_` and contains random bytes. The database stores
a SHA-256 hash and the scopes. The raw value is returned once, at creation.

<!-- verify: src/services/tokens.ts -->
```ts title="src/services/tokens.ts"
export class TokenService {
  constructor(
    private readonly database: AppDatabase,
    private readonly now: () => number = () => Date.now(),
  ) {}

  create(userId: number, input: CreateTokenInput): { raw: string; token: ApiToken } {
    const scopes = input.write ? 'todos:read todos:write' : 'todos:read';
    const raw = randomToken('todo_');
    const token = insertApiToken(this.database.db, {
      userId,
      name: input.name,
      tokenHash: hashToken(raw),
      scopes,
      createdAt: nowSeconds(this.now()),
    });
    return { raw, token };
  }

  ...

  verify(raw: string | undefined): { token: ApiToken; user: User } | null {
    if (!raw) return null;
    const found = findApiToken(this.database.db, hashToken(raw));
    if (!found) return null;
    touchApiToken(this.database.db, found.token.id, nowSeconds(this.now()));
    return found;
  }
```

The create method derives scopes from the `write` checkbox. The verify method
hashes the presented value, looks for an unrevoked row, and updates `lastUsedAt`.
The user id comes from the token owner, not from the request body.

## The API middleware

The API middleware reads the bearer value, verifies it, and checks the method's
scope. A missing or invalid token is `401`; a valid token without the needed
scope is `403`.

```ts
api.use('/v1/*', async (c, next) => {
  const token = c.get('services').tokens.verify(bearer(c));
  if (!token) return c.json(errorBody('unauthorized', '...'), 401);
  const needed = c.req.method === 'GET' ? 'todos:read' : 'todos:write';
  if (!TokenService.hasScope(token.token, needed)) return c.json(errorBody('forbidden', '...'), 403);
  c.set('apiUser', token.user);
  await next();
});
```

The API never sets a session cookie. A script does not need one, and a browser
session should not be created from a bearer token.

## Test the scopes

```console
$ bun test tests/api.test.ts
9 pass
0 fail
```

The read-only test lists tasks, then tries a POST and expects `403` with the
error envelope. The write test creates, updates, and deletes a task. The revoke
test proves a deleted token gets `401`.

<!-- verify: tests/api.test.ts -->
```ts title="tests/api.test.ts"
test('a read-only token can read but not write', async () => {
  const raw = await createToken(false);
  const list = await context.client.request('/api/v1/tasks', {
    headers: { authorization: `Bearer ${raw}` },
  });
  expect(list.status).toBe(200);
  expect(list.headers.get('set-cookie')).toBeNull();
  expect(await list.json()).toEqual([]);

  const created = await context.client.postJson('/api/v1/tasks', { title: 'API task' }, raw);
  expect(created.status).toBe(403);
  expect(await created.json()).toEqual({
    error: { code: 'forbidden', message: 'This token needs the todos:write permission.' },
  });
});
```

The test proves the scope at the API edge, not only in the service.

## If something went wrong

**A valid token gets `401`**: the raw value was hashed with a different function,
or the row is revoked. Check the prefix and the hash.

**A read-only token writes**: the scope check is only on the GET route. Apply the
middleware to every `/v1/*` route and choose the scope from the method.

## Save this step

```console
$ git add src/services/tokens.ts src/api/routes.ts
$ git commit -m "Add scoped API tokens"
```

Next, headers and rate limits harden the browser edge.

Next: [hardening the browser edge](/learn-ts-web/part-6/hardening-the-browser-edge/).
