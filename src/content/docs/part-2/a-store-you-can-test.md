---
title: A store you can test
description: Queries, ownership filters, and a service that hides SQL from routes.
---

A route should not write SQL. A query function should not decide an HTTP status.
The app keeps a small query layer between the service and SQLite, and a service
layer between the route and the rules. This page builds the task store and
proves that one owner cannot read another owner's rows.

## New words

| Word | Meaning |
|---|---|
| query | a function that reads or writes rows |
| transaction | a group of writes that must all succeed |
| ownership filter | a condition that limits rows to one user |
| count | an aggregate that returns how many rows match |
| returning | ask SQLite to hand back the changed row |

## The query

`insertTask` binds the values and asks SQLite to return the new row. `listTasks`
always includes `user_id`, even when the caller asks for every task.

<!-- verify: src/db/queries/tasks.ts -->
```ts title="src/db/queries/tasks.ts"
export function listTasks(
  db: AppDb,
  userId: number,
  filter: 'all' | 'active' | 'done' = 'all',
): Task[] {
  const where =
    filter === 'all'
      ? eq(tasks.userId, userId)
      : and(eq(tasks.userId, userId), eq(tasks.done, filter === 'done'));
  return db
    .select()
    .from(tasks)
    .where(where)
    .orderBy(desc(tasks.createdAt), desc(tasks.id))
    .all() as Task[];
}
```

The owner filter is not optional. A route cannot forget it because the route
does not call Drizzle.

## The counts

The page shows three numbers: all, active, and done. One grouped query is enough:

```ts
const rows = db
  .select({ done: tasks.done, total: count() })
  .from(tasks)
  .where(eq(tasks.userId, userId))
  .groupBy(tasks.done)
  .all();
```

The service adds the groups into the shape the page expects. A count query is
cheaper than loading every row only to call `.length`.

## The behavior

A service method owns the rule and the query. A test can call it without a
server, a port, or HTML. The test below also proves that another user gets a
`NotFound` rather than a row.

<!-- verify: tests/tasks-service.test.ts -->
```ts title="tests/tasks-service.test.ts"
test('get, update, toggle, and delete stay scoped to the owner', async () => {
  const task = context.services.tasks.create(userId, { title: 'Buy milk', category: 'errand' });
  const other = await context.services.auth.signup(
    'grace@example.com',
    'correct horse battery staple',
  );

  expect(() => context.services.tasks.get(other.id, task.id)).toThrow(NotFound);
```

The rest of the test updates, toggles, removes, and checks the counts. The
important part is the second user: the same id is a different row to them.

Run the test:

```console
$ bun test tests/tasks-service.test.ts
3 pass
0 fail
```

The store is now tested without a browser or a port.

## Why a query layer?

A query layer gives one place for the owner filter, the order, and the returning
clause. The service can stay about the rule: trim, validate, check ownership,
write. The route can stay about HTTP: read the form, call the service, redirect.

The layer also makes a future change visible. If every task query must include a
new tenant id, the query functions are the list to audit.

## If something went wrong

**A user sees another user's task**: one query omitted `eq(tasks.userId, ...)`.
Search the query folder, not the route. Add a test before the fix.

**`SQLITE_BUSY` under parallel tests**: the busy timeout is too low or a test is
holding a write transaction open. Keep transactions short and use a temp file
per test.

## Save this step

```console
$ git add src/db/queries/tasks.ts src/services/tasks.ts
$ git commit -m "Add the task queries and ownership rule"
```

Next, the services, settings, and Hono app become one shape.

Next: [the shape of the app](/learn-ts-web/part-2/the-shape-of-the-app/).
