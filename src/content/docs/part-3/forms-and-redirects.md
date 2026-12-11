---
title: Forms and redirects
description: Read a form, validate it, create a row, and answer with 303.
---

A server-rendered form is a normal HTML form. The browser sends a POST with
fields; the server validates them, writes the row, and redirects. The redirect
keeps the browser from reposting the same form when the reader refreshes.

## New words

| Word | Meaning |
|---|---|
| form data | the fields a browser sends from a form |
| `303 See Other` | redirect after a successful POST |
| draft | the values a form shows after a validation failure |
| `422` | the input is well formed but fails a rule |
| idempotent | safe to repeat without a second side effect |

## The form

The task form has a title, a category, a CSRF token, and a submit button. The
inputs are components with labels and names.

<!-- verify: src/web/components/tasks.tsx -->
```tsx title="src/web/components/tasks.tsx"
        <form method="post" action="/tasks" class="flex flex-col gap-3 sm:flex-row sm:items-end">
          <input type="hidden" name="csrf_token" value={csrfToken} />
          <div class="flex min-w-0 flex-1 flex-col gap-2">
            <Label for="title">Task</Label>
            <Input
              id="title"
              name="title"
              value={draftTitle}
              placeholder="What needs doing?"
              maxlength={200}
              required
            />
          </div>
          <div class="flex flex-col gap-2 sm:w-48">
            <Label for="category">Category</Label>
            <Input
              id="category"
              name="category"
              value={draftCategory}
              placeholder="errand"
              maxlength={50}
            />
          </div>
          <Button type="submit">Add task</Button>
        </form>
```

The `name` is what the server reads. The `id` is what the label points to. The
CSRF token is a hidden field because every state-changing form carries one.

## The route

The POST handler reads the body, validates the token, calls the service, and
redirects:

```ts
router.post('/tasks', async (c) => {
  const user = requireUser(c);
  if (user instanceof Response) return user;
  const form = await c.req.parseBody();
  if (!csrfValid(c, stringField(form, 'csrf_token'))) return renderError(c, 403, '...');
  c.get('services').tasks.create(user.id, {
    title: stringField(form, 'title'),
    category: stringField(form, 'category'),
  });
  return c.redirect('/tasks', 303);
});
```

On an invalid title, the service throws `InvalidInput`; the route renders the
same page with status `422`, the error message, and the draft values. The reader
does not lose the category they typed.

## Test the loop

```console
$ bun test tests/web-tasks.test.ts
5 pass
0 fail
```

The test posts the form with a cookie jar and a CSRF token, checks the redirect,
then reads the list. A second test posts an empty title and expects `422` with
the draft. A third test proves another user cannot toggle the task.

## Why redirect after success?

A browser refresh repeats the last request. If the last request was a POST, the
task is created twice. A `303` tells the browser to switch to a GET of the list.
The list can be refreshed safely.

The status also makes the test clear: success is a redirect, not a page that
contains a success message. The flash message, if any, travels in the query
string of the redirect.

## If something went wrong

**`422` with an empty draft**: the route re-rendered with default values. Pass
the submitted title and category back to the component.

**The form submits twice**: the success returned `200` or `302` without a
redirect. Use `303` and `Location`.

## Save this step

```console
$ git add src/web/routes.tsx src/web/components/tasks.tsx
$ git commit -m "Create tasks from a form"
```

Next, expected errors become HTML pages or JSON envelopes.

Next: [errors become responses](/learn-ts-web/part-3/errors-become-responses/).
