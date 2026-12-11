---
title: Two interfaces, one app
description: Prove the web page and the API read and write the same tasks.
---

A web page and an API can look separate and still share one database. The risk
is that they drift: the page creates a task the API cannot see, or the API
returns a shape the page does not use. A cross-interface test makes the shared
service visible.

## New words

| Word | Meaning |
| --- | --- |
| cross-interface | a test that uses two entry points |
| adapter | web or API code that calls the service |
| contract | the shape and status a client can rely on |
| Swagger UI | a browser page generated from OpenAPI |
| OpenAPI document | the JSON description at `/api/openapi.json` |

## The test

The test creates a task through the form, lists it through the API, creates a
task through the API, and reads both on the web page.

<!-- verify: tests/cross-interface.test.ts -->
```ts title="tests/cross-interface.test.ts"
test('a web task is visible through the API and an API task is visible on the web', async () => {
  const csrf = await context.client.csrf('/tasks');
  const createdOnWeb = await context.client.postForm('/tasks', {
    title: 'Made on the web',
    category: 'web',
    csrf_token: csrf,
  });
  expect(createdOnWeb.status).toBe(303);

  const token = await writeToken();
  const apiList = await context.client.request('/api/v1/tasks', {
    headers: { authorization: `Bearer ${token}` },
  });
  expect(apiList.status).toBe(200);
  const apiTasks = (await apiList.json()) as Array<{ title: string; id: number }>;
  expect(apiTasks.map((task) => task.title)).toContain('Made on the web');

  const createdOnApi = await context.client.postJson(
    '/api/v1/tasks',
    { title: 'Made through the API', category: 'api' },
    token,
  );
  expect(createdOnApi.status).toBe(201);
  const webPage = await (await context.client.get('/tasks')).text();
  expect(webPage).toContain('Made on the web');
  expect(webPage).toContain('Made through the API');
});
```

Run it:

```console
$ bun test tests/cross-interface.test.ts
1 pass
0 fail
```

The test would fail if either adapter used a different database, a different
owner id, or a different task service. It is the strongest proof that the two
interfaces are one app.

## The docs

The OpenAPI document is generated from the route schemas. Swagger UI is served
from local assets at `/api/docs`; the document is at `/api/openapi.json`. The
page uses the same bearer tokens as the API.

The docs are a third view of the contract, not a third implementation. A stale
manual document would drift; a generated one changes with the code.

## Why one service?

The service owns the rule once. The web adapter parses a form; the API adapter
parses JSON. Both call `tasks.create`, `tasks.list`, and the same ownership
checks. A bug fix in the service reaches both.

The adapters still differ where they should: status codes, content types, and
error rendering. The test protects the shared part; the API tests protect the
differences.

## If something went wrong

**The API list is empty after a web create**: the two adapters use different
databases or different user ids. Check the app factory and the session/token
owner.

**The web page does not show an API task**: the page is reading a cached list, or
it filters by a different owner. Read the service result before the render.

## Save this step

```console
$ git add tests/cross-interface.test.ts
$ git commit -m "Test the web and API together"
```

Next, the app goes to production with logs, migrations, and a container.

Next: [production logs](/learn-ts-web/part-8/production-logs/).
