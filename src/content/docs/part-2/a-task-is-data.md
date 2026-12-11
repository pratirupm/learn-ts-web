---
title: A task is data
description: One schema, one TypeScript type, and one Zod rule for a task.
---

A task exists in three places: a SQLite row, a TypeScript value inside the
server, and a JSON object at the edge. The app keeps those shapes close, but it
does not pretend they are identical. The row has a database id; the API has a
contract; the form has text from a browser.

## New words

| Word | Meaning |
|---|---|
| ORM | a library that maps tables and queries to typed objects |
| inferred type | a type TypeScript reads from another declaration |
| boundary | the edge where input enters or output leaves |
| validation | checking that input has the shape and limits you expect |
| nullable | a value that may be missing |

## The schema

Drizzle describes the table in TypeScript. The callback adds an index that the
queries use for the owner filter and done flag.

<!-- verify: src/db/schema.ts -->
```ts title="src/db/schema.ts"
export const tasks = sqliteTable(
  'tasks',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    category: text('category').notNull().default(''),
    done: integer('done', { mode: 'boolean' }).notNull().default(false),
    createdAt: integer('created_at').notNull(),
  },
  (table) => [index('tasks_user_id_done').on(table.userId, table.done)],
);
```

`$inferSelect` turns the table into a row type. The service uses that type for a
task it has already stored. The input type is separate because a new task has no
id yet.

## The boundary

A form sends strings. Zod trims the title, caps the length, and defaults the
category. The same schema can be used from the MPA and the API.

<!-- verify: src/domain/models.ts -->
```ts title="src/domain/models.ts"
export const taskInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Task cannot be empty.')
    .max(200, 'Keep the title under 200 characters.'),
  category: z.string().trim().max(50, 'Keep the category under 50 characters.').default(''),
});
```

The error messages are part of the form. A failure returns a field name and a
sentence, so the page can place the message next to the input.

## The behavior

`parseTaskInput` runs the schema and turns a failure into an `InvalidInput`
error. The service calls it before it writes a row. Write the test for the
empty-title branch:

```ts
test('empty titles are rejected', () => {
  expect(() => context.services.tasks.create(userId, { title: '   ', category: '' })).toThrow(
    InvalidInput,
  );
});
```

Run the service test file:

```console
$ bun test tests/tasks-service.test.ts
3 pass
0 fail
```

The test passes because the validation and the service agree on the rule. The
API gets the same error and maps it to a `422` response later.

## Row, domain, and JSON

The database row uses `created_at`, the TypeScript value uses `createdAt`, and
the API returns `created_at` again. Those small translations belong in one
place. If every route invents its own field names, the client and the page drift
apart.

Keep the database model close to SQL. Keep the API model close to the contract.
Use a small mapper at the edge rather than teaching the database about HTML.

## If something went wrong

**`SQLITE_ERROR: no such column: user_id`**: the migration was not applied, or
the schema changed without a new migration. Run `bun run db:generate` and
`bun run db:migrate`.

**`ZodError` reaches the route**: the route called `taskInputSchema.parse`
without catching the failure. Use the service or map the error at the edge.

## Save this step

```console
$ git add src/db/schema.ts src/domain/models.ts
$ git commit -m "Describe tasks with Drizzle and Zod"
```

Next, the queries and the service become a store you can test.

Next: [a store you can test](/learn-ts-web/part-2/a-store-you-can-test/).
