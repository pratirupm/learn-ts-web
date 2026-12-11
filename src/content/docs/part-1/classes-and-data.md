---
title: Classes and data
description: Classes, constructors, methods, and the type alias behind an object.
---

A class groups data with the methods that change it. A type alias describes the
plain object a class can accept or return. The app uses both: service classes
hold rules, and type aliases describe the rows and payloads at the edges.

## New words

| Word | Meaning |
|---|---|
| class | a blueprint for objects with data and methods |
| constructor | the code that creates an instance |
| method | a function attached to an object |
| `this` | the current instance inside a method |
| readonly | a property that cannot be reassigned |

## The behavior

A `Task` object stores an id, title, and done flag. `toggle()` flips the flag and
returns the task so calls can chain. `toJSON()` returns a plain object.

Write the test:

<!-- verify: repo:reference/first-typescript/tests/classes.test.ts -->
```ts title="tests/classes.test.ts"
import { expect, test } from 'bun:test';
import { Task } from '../src/classes';

test('a task can be toggled without losing its data', () => {
  const task = new Task({ id: 1, title: 'Buy milk', done: false });
  expect(task.toggle().done).toBe(true);
  expect(task.toJSON()).toEqual({ id: 1, title: 'Buy milk', done: true });
});
```

Add the class:

<!-- verify: repo:reference/first-typescript/src/classes.ts -->
```ts title="src/classes.ts"
export type TaskData = {
  id: number;
  title: string;
  done: boolean;
};

export class Task {
  readonly id: number;
  title: string;
  done: boolean;

  constructor(data: TaskData) {
    this.id = data.id;
    this.title = data.title;
    this.done = data.done;
  }

  toggle(): this {
    this.done = !this.done;
    return this;
  }

  toJSON(): TaskData {
    return { id: this.id, title: this.title, done: this.done };
  }
}
```

The constructor copies the fields onto the instance. `readonly id` can be set in
the constructor and not changed later. `toggle(): this` returns the instance,
which is why `task.toggle().done` works.

Run the test:

```console
$ bun test tests/classes.test.ts
1 pass
0 fail
```

The class and its test agree on the stored shape.

## Class or plain object?

A plain object is enough when the data has no behavior. Use a class when the
data and the rule belong together. The app's services are classes because they
hold a database and a clock; the API payloads are plain Zod objects because they
cross a boundary and need no methods.

Do not put a database connection in a class that a test can replace with a
plain value. The app keeps the service constructor small for that reason.

## If something went wrong

**`Property 'toggle' does not exist on type 'TaskData'`**: the variable is typed
as the plain data, not the class. Use `new Task(data)` or change the type.

**`Cannot assign to 'id' because it is a read-only property`**: a second write
to `id` after the constructor. Ids do not change; create a new object instead.

## Save this step

```console
$ git add src/classes.ts tests/classes.test.ts
$ git commit -m "Add a Task class"
```

Next, tests and errors make failures say what went wrong.

Next: [tests and errors](/learn-ts-web/part-1/tests-and-errors/).
