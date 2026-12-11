---
title: Writes and status codes
description: Return 201, 204, 401, 403, 404, and 422 for the right reasons.
---

A JSON client needs to know what happened without reading the prose. The status
code is the first signal. The error envelope is the second. A successful create
returns the new row and `201`; a delete returns `204`; a missing row returns
`404`; a bad body returns `422`.

## New words

| Word | Meaning |
| --- | --- |
| `201 Created` | the request created a new resource |
| `204 No Content` | the request succeeded and has no body |
| `401 Unauthorized` | authentication is missing or invalid |
| `403 Forbidden` | authentication worked but a scope is missing |
| validation error | a body that fails the schema |

## The create handler

The route definition has already validated the body. The handler calls the
service, maps the row to the public shape, and returns `201`.

<!-- verify: src/api/routes.ts -->
```ts title="src/api/routes.ts"
api.openapi(createTask, (c) => {
  const user = c.get('apiUser');
  const body = c.req.valid('json');
  try {
    const task = c.get('services').tasks.create(user.id, body);
    return c.json(taskOut(task), 201);
  } catch (error) {
    if (error instanceof InvalidInput) {
      return c.json(errorBody('invalid_input', error.message), 422);
    }
    throw error;
  }
});
```

The handler still catches `InvalidInput` because the service can reject a value
the schema allows, such as a title that becomes empty after a rule change. The
route owns the HTTP status; the service owns the rule.

## The status table

| Situation | Status | Body |
| --- | --- | --- |
| List or read | `200` | task or array |
| Create | `201` | new task |
| Update | `200` | changed task |
| Delete | `204` | empty |
| No token | `401` | error envelope |
| Wrong scope | `403` | error envelope |
| Missing or foreign row | `404` | error envelope |
| Bad body | `422` | error envelope |
| Too many attempts | `429` | error envelope |

A client can switch on the status and read `error.code` for the detail. The
message is for a person; the code is for the program.

## Test writes

```console
$ bun test tests/api.test.ts
9 pass
0 fail
```

The write test creates a task, lists it, patches the title, deletes it, and
checks the empty `204` body. The invalid-body test checks `422` and the envelope.
The missing-token test checks `401`; the read-only test checks `403`.

## If something went wrong

**A create returns `200`**: the handler used the default status. Pass `201` as
the second argument to `c.json`.

**A delete returns JSON**: `c.body(null, 204)` sends no body. A `c.json` with
`204` is invalid because the status forbids content.

## Save this step

```console
$ git add src/api/routes.ts tests/api.test.ts
$ git commit -m "Return explicit API status codes"
```

Next, prove the two interfaces share one app.

Next: [two interfaces, one app](/learn-ts-web/part-7/two-interfaces-one-app/).
