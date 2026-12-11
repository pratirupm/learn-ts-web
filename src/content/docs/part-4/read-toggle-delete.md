---
title: Read, toggle, delete
description: Close the task loop with three POST routes and one list page.
---

A task list is not useful until a reader can change it. This page adds the toggle
and delete actions. Each action is a small form with a CSRF token; each success
redirects back to the list. The list page renders the same data the service
returns.

## New words

| Word | Meaning |
|---|---|
| toggle | flip a boolean between true and false |
| action | a form that changes state |
| confirmation | a page that asks before a destructive action |
| redirect | a response that sends the browser to another URL |
| empty state | the page shown when a list has no rows |

## The row

A task row has a toggle form, the title, the category, the date, and links to
edit or delete. The toggle is a POST because it changes state.

<!-- verify: src/web/components/tasks.tsx -->
```tsx title="src/web/components/tasks.tsx"
const TaskRow: FC<{ task: Task; csrfToken: string }> = ({ task, csrfToken }) => (
  <li class="flex flex-col gap-3 border-b border-border py-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
    <div class="flex min-w-0 items-start gap-3">
      <form method="post" action={`/tasks/${task.id}/toggle`} class="pt-0.5">
        <input type="hidden" name="csrf_token" value={csrfToken} />
        <Button
          type="submit"
          variant="outline"
          size="sm"
          aria-label={task.done ? 'Mark active' : 'Mark done'}
        >
          {task.done ? 'Undo' : 'Done'}
        </Button>
      </form>
      <div class="min-w-0">
        <p
          class={task.done ? 'truncate text-muted-foreground line-through' : 'truncate font-medium'}
        >
          {task.title}
        </p>
        <div class="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {task.category ? <Badge variant="secondary">{task.category}</Badge> : null}
          <span>{dateLabel(task.createdAt)}</span>
          <span>{task.done ? 'Done' : 'Active'}</span>
        </div>
      </div>
    </div>
    <div class="flex items-center gap-1">
      <a href={`/tasks/${task.id}/edit`} class={buttonVariants({ variant: 'ghost', size: 'sm' })}>
        Edit
      </a>
      <a href={`/tasks/${task.id}/delete`} class={buttonVariants({ variant: 'ghost', size: 'sm' })}>
        Delete
      </a>
    </div>
  </li>
);
```

The `aria-label` changes when the state changes. The visible text changes too,
so a reader can see what the button will do.

## The routes

The toggle route reads the id, checks the CSRF token, calls the service, and
redirects. A missing row is a `404`; the service raises `NotFound` and the error
handler renders the page.

```ts
router.post('/tasks/:id/toggle', async (c) => {
  const user = requireUser(c);
  const form = await readForm(c);
  if (!csrfValid(c, stringField(form, 'csrf_token'))) return renderError(c, 403, '...');
  c.get('services').tasks.toggle(user.id, Number(c.req.param('id')));
  return c.redirect('/tasks', 303);
});
```

The delete route has the same shape. The GET delete page asks first; the POST
does the removal. A link never changes state on its own.

## Test the loop

```console
$ bun test tests/web-tasks.test.ts
5 pass
0 fail
```

The first test creates a task, toggles it, filters for done, deletes it, and
checks that the title is gone. The filter is a query string; the service still
checks the owner.

## The empty state

When the list is empty, the page shows “No tasks here yet. Add one above.” The
empty state is a normal branch, not an error. A new account sees it on the first
visit.

## If something went wrong

**The toggle changes the wrong task**: the route uses a different id than the
form. Check the `action` URL and the `Number(c.req.param('id'))`.

**Delete returns `200` and the task remains**: the route returned the page
without calling the service, or the service removed a row for another user.

## Save this step

```console
$ git add src/web/routes.tsx src/web/components/tasks.tsx
$ git commit -m "Toggle and delete tasks"
```

Next, filters and editing make the list feel complete.

Next: [filters and editing](/learn-ts-web/part-4/filters-and-editing/).
