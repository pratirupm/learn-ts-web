---
title: Tests and errors
description: Throw named errors, catch them, and make failures explain the fix.
---

An error is a message to the person who has to fix the problem. A test can check
that a function throws the right error and that the message names the field. In
this page we create a named error for a bad task title and prove when it fires.

## New words

| Word | Meaning |
|---|---|
| exception | an error value that stops the current function |
| `throw` | stop and raise an error |
| `try` / `catch` | run code and handle an error from it |
| error class | a custom type that extends `Error` |
| assertion | an `expect` call that states what must be true |

## The behavior

`requireTitle` trims a title and returns it. An empty title throws a `TaskError`
with the message `Task cannot be empty.` The error has a stable name so a caller
can tell it apart from a database failure.

Write the test:

<!-- verify: repo:reference/first-typescript/tests/errors.test.ts -->
```ts title="tests/errors.test.ts"
import { expect, test } from 'bun:test';
import { requireTitle, TaskError } from '../src/errors';

test('a bad title throws a named error', () => {
  expect(() => requireTitle(' ')).toThrow(TaskError);
});

test('the error message explains the fix', () => {
  expect(() => requireTitle('')).toThrow('Task cannot be empty.');
});
```

Add the error and the rule:

<!-- verify: repo:reference/first-typescript/src/errors.ts -->
```ts title="src/errors.ts"
export class TaskError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TaskError';
  }
}

export function requireTitle(raw: string): string {
  const title = raw.trim();
  if (!title) throw new TaskError('Task cannot be empty.');
  return title;
}
```

`extends Error` keeps the stack trace. Setting `this.name` makes log output and
the error message say `TaskError` instead of a generic `Error`.

Run the tests:

```console
$ bun test tests/errors.test.ts
2 pass
0 fail
```

Both tests pass. The first checks the type; the second checks the message a
reader will see.

## Catching an error

A caller can handle the expected error without hiding a bug:

```ts
try {
  requireTitle('');
} catch (error) {
  if (error instanceof TaskError) {
    console.log(error.message);
  } else {
    throw error;
  }
}
```

`instanceof` narrows the `unknown` value inside the catch. The `else` branch
rethrows anything unexpected. A catch block that swallows every error makes the
next failure much harder to find. Name the error after the rule that failed, not
after the function that happened to call it.

## If something went wrong

**`Error: Task cannot be empty.` instead of `TaskError`**: the class did not set
`this.name`, or the function throws a plain `Error`.

**`error is of type 'unknown'`**: TypeScript will not let you read `.message`
until you narrow it with `instanceof Error`.

## Save this step

```console
$ git add src/errors.ts tests/errors.test.ts
$ git commit -m "Add a named task error"
```

Next, iterators produce values one at a time.

Next: [iterators and generators](/learn-ts-web/part-1/iterators-and-generators/).
