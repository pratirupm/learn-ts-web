---
title: Testing and debugging
description: The test client, coverage, focused tests, and a server you can inspect.
---

The app's tests run in process. A test calls the Hono app with a request and
reads the response; no port is opened. A few checks start a real server or a
cluster to test the transport.

## The test client

```ts
const response = await app.request('/tasks');
expect(response.status).toBe(200);
```

`app.request` uses the Web `Request` and `Response`. A cookie jar helper stores
`Set-Cookie` and sends it on the next call. A CSRF helper extracts the hidden
token from a rendered page.

## One test

```console
$ bun test tests/web-tasks.test.ts
```

Bun runs the file and prints each test. A failing assertion prints the expected
and received values. The first failure is the one to read.

## Coverage

```console
$ bun run coverage
```

The gate fails below 90% functions or lines. Coverage is a floor, not a goal.
A line can be covered by a test that asserts nothing useful.

## Debugging a server

```console
$ bun --inspect src/main.ts
```

Open the inspector URL in a Chromium browser. A breakpoint in a route shows the
request context, the form values, and the current user. Do not leave the
inspector open in production.

## Reading a request

```console
$ curl -i -c jar -b jar http://127.0.0.1:3000/login
```

The response headers show the status, `Set-Cookie`, and `X-Request-ID`. The body
shows the form. Use the same jar on the POST, or the CSRF cookie is missing.

## Common failures

- A test sees another test's data: use a temp database per test.
- A form gets `403`: the CSRF cookie and form token came from different pages.
- A type error appears only in CI: run `bun run typecheck` before the tests.
- A route works in process and fails on a port: check the cookie flags and the
  static file path.
