---
title: JSON from the same services
description: Describe the API with Zod and mount it beside the MPA.
---

The web pages and the API are two adapters over one service. The API does not
open its own database or copy the task rules. It reads JSON, validates it with
Zod, calls the same `TaskService`, and serializes the result.

## New words

| Word | Meaning |
| --- | --- |
| JSON | a text format for objects and arrays |
| OpenAPI | a machine-readable description of an HTTP API |
| adapter | code that connects a transport to a service |
| schema | the shape and limits of a value |
| content type | the media type of a request or response |

## Add the tools

```console
$ bun add @hono/zod-openapi @hono/swagger-ui
$ bun add --dev swagger-ui-dist
```

The first two packages provide the OpenAPI router and the docs middleware. The
last one provides the local Swagger UI assets; copy them into `src/static/swagger`
so the strict script policy can stay in place.

## The schemas

The API has an input schema and an output schema. The output uses
`created_at`, which is the public field name; the service uses `createdAt`.

<!-- verify: src/api/schemas.ts -->
```ts title="src/api/schemas.ts"
import { z } from '@hono/zod-openapi';

export const TaskOut = z
  .object({
    id: z.number().int().positive(),
    title: z.string(),
    category: z.string(),
    done: z.boolean(),
    created_at: z.number().int(),
  })
  .openapi('Task');

export const TaskCreateIn = z
  .object({
    title: z.string().trim().min(1).max(200),
    category: z.string().trim().max(50).default(''),
  })
  .openapi('TaskCreate');

export const TaskUpdateIn = z
  .object({
    title: z.string().trim().min(1).max(200),
    category: z.string().trim().max(50).default(''),
  })
  .openapi('TaskUpdate');

export const TaskIdParam = z.object({
  id: z.coerce.number().int().positive(),
});

export const ErrorOut = z
  .object({
    error: z.object({
      code: z.string(),
      message: z.string(),
    }),
  })
  .openapi('Error');
```

The `.openapi('Task')` name is what Swagger UI shows. The same schema validates
the body and builds the docs; there is no second description to drift. A JSON
request must also send the JSON content type, or the validator rejects the body
before the handler runs.

## The route definition

A route says its method, path, security, body, and responses. The handler reads
the validated body from `c.req.valid('json')`.

<!-- verify: src/api/routes.ts -->
```ts title="src/api/routes.ts"
const createTask = createRoute({
  method: 'post',
  path: '/v1/tasks',
  tags: ['tasks'],
  security,
  request: {
    body: {
      content: { 'application/json': { schema: TaskCreateIn } },
      required: true,
    },
  },
  responses: {
    201: {
      content: { 'application/json': { schema: TaskOut } },
      description: 'Created task',
    },
    401: errorResponse('Missing or invalid token'),
    403: errorResponse('Missing scope'),
    422: errorResponse('Invalid task'),
  },
});
```

The route is mounted under `/api`, so the public path is `/api/v1/tasks`. The
generated document uses a server URL of `/api`; Swagger UI joins the two.

## Test the shape

```console
$ bun test tests/api.test.ts
9 pass
0 fail
```

The test creates a token, calls the list and create routes, checks the status,
and parses the JSON. The docs test checks `/api/openapi.json` and `/api/docs`.

## If something went wrong

**`415 Unsupported Media Type`**: the request did not send
`content-type: application/json`. Add the header.

**The API path in the docs is wrong**: the route was defined without the `/api`
mount, or the server URL is missing. Check `servers` in the document.

## Save this step

```console
$ git add src/api/schemas.ts src/api/routes.ts
$ git commit -m "Describe the JSON API with Zod"
```

Next, writes need clear status codes and a stable error body.

Next: [writes and status codes](/learn-ts-web/part-7/writes-and-status-codes/).
