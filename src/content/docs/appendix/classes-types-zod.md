---
title: Classes, types, and Zod
description: When to use a class, a type alias, or a runtime schema.
---

A class holds behavior and state. A type alias describes a shape at compile time.
A Zod schema checks a value at runtime. The app uses all three at different
edges.

## A class for a service

```ts
class TaskService {
  constructor(private readonly database: AppDatabase) {}

  create(userId: number, title: string): Task {
    return insertTask(this.database.db, { userId, title });
  }
}
```

The constructor receives its dependencies. A test can pass a temporary database.
The service does not import Hono or read a request.

## A type alias for data

```ts
type Task = {
  id: number;
  title: string;
  done: boolean;
};

function isDone(task: Task): boolean {
  return task.done;
}
```

The type exists only in the editor and the compiler. It costs nothing at runtime
and catches a wrong property before the code runs.

## A Zod schema at a boundary

```ts
const taskInput = z.object({
  title: z.string().trim().min(1).max(200),
  category: z.string().trim().max(50).default(''),
});

const parsed = taskInput.safeParse(form);
if (!parsed.success) {
  return invalid(parsed.error);
}
```

A form value is `unknown` until a schema checks it. `safeParse` returns a result
instead of throwing, so the route can render a field error. `z.infer` turns the
schema into a TypeScript type.

## Which one?

- A class when the code owns a resource or a rule with dependencies.
- A type alias for a shape that never crosses a runtime boundary.
- A Zod schema when bytes arrive from a browser, a file, or a network.

The app's task row uses a Drizzle table, the service uses a class, the form and
API use Zod. The names stay close so a reader can follow the value.
