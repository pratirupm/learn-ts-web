---
title: Filters and editing
description: Query-string filters, an edit form, and a delete confirmation page.
---

A long list needs filters. A wrong row needs an edit page. A destructive action
needs a confirmation. All three use the same task service and the same ownership
rule; only the URLs and the pages change.

## New words

| Word | Meaning |
|---|---|
| query string | the `?filter=active` part of a URL |
| filter | a condition that narrows a list |
| edit form | a form prefilled with an existing row |
| confirmation page | a page that asks before a destructive POST |
| draft | values shown after a validation failure |

## Filters

The filter is a link, not a client-side control. The server reads `filter`,
validates it, and asks the service for the matching rows.

<!-- verify: src/web/components/tasks.tsx -->
```tsx title="src/web/components/tasks.tsx"
        <div class="flex flex-wrap gap-2">
          {filters.map((item) => (
            <a
              href={item.value === 'all' ? '/tasks' : `/tasks?filter=${item.value}`}
              class={buttonVariants({
                variant: item.value === filter ? 'secondary' : 'ghost',
                size: 'sm',
              })}
            >
              {item.label}
            </a>
          ))}
        </div>
```

A bad `filter` value falls back to `all` in `parseTaskFilter`. The page does not
trust the query string only because it came from a link.

## Editing

The edit page is a form with the current title and category. The POST route calls
`tasks.update`, which repeats the same validation and ownership checks.

<!-- verify: src/web/components/tasks.tsx -->
```tsx title="src/web/components/tasks.tsx"
export const EditTaskPage: FC<EditTaskPageProps> = ({
  task,
  csrfToken,
  error,
  draftTitle = task.title,
  draftCategory = task.category,
}) => (
  <TaskFormPage
    action={`/tasks/${task.id}`}
    title={`Task ${task.id}`}
    heading="Edit task"
    description="Change the title or category, then save."
    csrfToken={csrfToken}
    error={error}
    draftTitle={draftTitle}
    draftCategory={draftCategory}
    submitLabel="Save task"
  />
);
```

The defaults come from the stored task. On a validation failure, the route passes
the draft values back, so the reader's correction is not lost.

## Deleting

The delete link opens a confirmation page. The page shows the title and a POST
form with the CSRF token. The POST is the only request that removes the row.

```tsx
<form method="post" action={`/tasks/${task.id}/delete`}>
  <input type="hidden" name="csrf_token" value={csrfToken} />
  <Button type="submit" variant="destructive">Delete task</Button>
</form>
```

A confirmation page is a server-rendered safety step. It is not a browser
`confirm()` dialog, so it works without JavaScript.

## Test the pages

```console
$ bun test tests/web-tasks.test.ts
5 pass
0 fail
```

The tests open the edit page, update the title, use an empty title to get `422`,
open the delete page, and confirm the removal. Another test proves a second user
gets `404` for the edit, delete, and update routes.

## If something went wrong

**The edit page is empty**: the route passed no task, or the service returned a
different user's row. Check the id and the owner.

**A filter shows every task**: `parseTaskFilter` received an unknown value and
fell back to `all`, or the service ignored the filter argument.

## Save this step

```console
$ git add src/web/routes.tsx src/web/components/tasks.tsx
$ git commit -m "Add filters and edit pages"
```

Next, look at the app from outside the test client.

Next: [from the outside](/learn-ts-web/part-4/from-the-outside/).
