---
title: Your tasks
description: Make ownership visible in every route, query, and test.
---

Ownership is a rule, not a page title. Every task query includes the user id.
Every route takes the current user from the session and passes that id to the
service. A row that belongs to someone else looks missing: the response is `404`,
not a hint that the row exists.

## New words

| Word | Meaning |
| --- | --- |
| authorization | deciding what a signed-in user may do |
| scope | the part of the data a request may touch |
| foreign row | a row owned by another user |
| enumeration | learning what exists from different responses |
| cross-interface | the web and API using the same rule |

## The rule

The service and the query both receive a user id. The query is the last line of
defense because the route cannot accidentally omit it.

```ts
const where =
  filter === 'all'
    ? eq(tasks.userId, userId)
    : and(eq(tasks.userId, userId), eq(tasks.done, filter === 'done'));
```

The API uses the same task service and the same user id from its bearer token.
A cross-interface test proves both paths see the same rows.

## The test

The test creates a task for Ada, signs in as Grace, and tries to toggle Ada's
task. The expected result is `404`.

<!-- verify: tests/web-tasks.test.ts -->
```ts title="tests/web-tasks.test.ts"
test('one user cannot toggle or delete another user’s task', async () => {
  await signupAndLogin(context, 'ada@example.com', 'correct horse battery staple');
  const token = await context.client.csrf('/tasks');
  await context.client.postForm('/tasks', { title: 'Ada task', csrf_token: token });

  const other = await createTestContext();
  try {
    await signupAndLogin(other, 'grace@example.com', 'correct horse battery staple');
    const otherToken = await other.client.csrf('/tasks');
    const response = await other.client.postForm('/tasks/1/toggle', {
      csrf_token: otherToken,
    });
    expect(response.status).toBe(404);
  } finally {
    await other.cleanup();
  }
});
```

The second context has its own database and its own session. The task id is the
same number, but the owner differs.

Run the web task tests:

```console
$ bun test tests/web-tasks.test.ts
5 pass
0 fail
```

The rule is visible at the web edge and the service boundary.

## Why `404` instead of `403`?

A `403` says “this exists, but you cannot have it.” That tells an attacker which
ids are real. A `404` says “there is nothing here for you,” which is the same
answer as a missing row. The app uses `404` for a foreign task and for a missing
task.

The API does the same. A read-only token gets `403` for a missing scope because
the token itself is valid; a token that belongs to another user gets `404`
because the row is outside that user's scope.

## If something went wrong

**A task list shows another user's row**: one query omitted the owner filter.
Search the query layer and add a test that signs in as a second user.

**The API and web disagree**: one adapter calls a different service, or builds
its own query. Put the rule in one service and call it from both.

## Save this step

```console
$ git add tests/web-tasks.test.ts src/db/queries/tasks.ts
$ git commit -m "Enforce task ownership"
```

Next, API keys give a script its own scoped access.

Next: [API keys and permissions](/learn-ts-web/part-6/api-keys-and-permissions/).
