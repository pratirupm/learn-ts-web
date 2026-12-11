---
title: Errors become responses
description: Turn domain errors into 404, 422, or JSON without leaking internals.
---

A service raises a domain error. A route should not catch every error by hand.
The app lets the expected errors reach one handler, which chooses an HTML page or
a JSON envelope from the request path. Unexpected errors become a generic
`500`.

## New words

| Word | Meaning |
|---|---|
| domain error | a named failure a service can raise |
| error handler | code that maps an error to a response |
| envelope | a stable JSON shape around an error |
| not found | the row is missing or belongs to another user |
| internal error | an unexpected failure that should not leak details |

## The behavior

A missing task is a `404`. An invalid title is a `422`. An API request with a bad
token is a `401` with JSON. A page request gets HTML. A bug gets a `500` with a
short message and a request id in the log.

The app's not-found and error handlers live next to each other:

<!-- verify: src/app.tsx -->
```tsx title="src/app.tsx"
  app.notFound((c) => {
    if (c.req.path.startsWith('/api')) {
      return c.json(
        { error: { code: 'not_found', message: 'That API route does not exist.' } },
        404,
      );
    }
    c.status(404);
    return c.render(
      <ErrorPage status={404} message="That page does not exist." requestId={c.get('requestId')} />,
      { title: '404' },
    );
  });

  app.onError((error, c) => {
    logger.error('request failed', {
      request_id: c.get('requestId'),
      path: c.req.path,
      error: error.message,
    });
    const status = error instanceof DomainError ? error.status : 500;
    const message = status === 500 ? 'Something went wrong.' : error.message;
    if (c.req.path.startsWith('/api')) {
      return c.json(
        {
          error: {
            code: error instanceof DomainError ? error.code : 'internal_error',
            message,
          },
        },
        status as 400,
      );
    }
    c.status(status as 400);
    return c.render(
      <ErrorPage status={status} message={message} requestId={c.get('requestId')} />,
      { title: String(status) },
    );
  });
```

The path decides the format. An API client parses JSON; a browser can read the
error page. The message for a `500` is generic; the real message goes to the log
with the request id.

## The domain errors

`src/domain/errors.ts` defines `InvalidInput`, `NotFound`, `Conflict`,
`Unauthorized`, and `Forbidden`. Each has a status and a code. A service can
raise `NotFound('That task does not exist.')` without importing Hono.

The route can catch a specific error when it needs a different page. The task
toggle catches `NotFound` and renders the error page. Everything else bubbles.

## Test the mapping

```console
$ bun test tests/web-errors.test.ts
7 pass
0 fail
```

The test calls an unknown page, an unknown static file, an unknown API route, and
invalid forms. It checks the status and the visible message. The API test checks
the JSON envelope separately.

## Why a stable envelope?

A client needs one place to read the error code and message. If one route returns
`{detail}`, another returns a bare string, and another returns HTML, every client
needs a parser for each. The envelope is small and consistent:

```json
{ "error": { "code": "not_found", "message": "That task does not exist." } }
```

The code is for the program; the message is for the person. Keep internal stack
traces out of both.

## If something went wrong

**A `500` page shows a database message**: the handler is returning
`error.message` for every status. Use the generic message when the status is
`500`.

**An API request gets HTML**: the path check is missing or the API route
returned `c.html`. Check `c.req.path.startsWith('/api')`.

## Save this step

```console
$ git add src/app.tsx src/domain/errors.ts
$ git commit -m "Map domain errors to responses"
```

Next, the loop closes with read, toggle, and delete.

Next: [read, toggle, delete](/learn-ts-web/part-4/read-toggle-delete/).
