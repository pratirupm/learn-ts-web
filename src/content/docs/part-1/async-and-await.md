---
title: Async and await
description: Promises, parallel work, and the order a server waits for I/O.
---

A server spends much of its time waiting: for a password hash, a file, a
database, or another service. `async` and `await` let the rest of the program
run while that work waits. A promise is the value that represents the work.

## New words

| Word | Meaning |
|---|---|
| promise | a value that will settle later |
| `async` | mark a function that returns a promise |
| `await` | pause this function until a promise settles |
| parallel | start independent work together |
| I/O | input and output, such as files or network calls |

## The behavior

`loadTitles` takes a loader and a list of ids. It starts all the loads and waits
for the group. The tests use a loader that returns a promise immediately; the
shape is the same as a database or HTTP call.

Write the test:

<!-- verify: repo:reference/first-typescript/tests/async.test.ts -->
```ts title="tests/async.test.ts"
import { expect, test } from 'bun:test';
import { loadTitles } from '../src/async';

test('loads several titles at the same time', async () => {
  const titles = await loadTitles(async (id) => `Task ${id}`, [1, 2, 3]);
  expect(titles).toEqual(['Task 1', 'Task 2', 'Task 3']);
});
```

Add the function:

<!-- verify: repo:reference/first-typescript/src/async.ts -->
```ts title="src/async.ts"
export type Loader = (id: number) => Promise<string>;

export async function loadTitles(loader: Loader, ids: number[]): Promise<string[]> {
  return Promise.all(ids.map((id) => loader(id)));
}

export function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
```

`Promise.all` starts each call and waits for all of them. The results stay in
the input order, even when the calls finish in another order. That property is
why the test can compare an array.

Run the test:

```console
$ bun test tests/async.test.ts
1 pass
0 fail
```

The test itself is `async` and awaits the result. Without `await`, the assertion
would compare a promise with an array and fail.

## Sequential or parallel?

Use `Promise.all` when the calls do not depend on each other. Use a loop with
`await` when each call needs the previous result:

```ts
for (const id of ids) {
  const title = await loader(id);
  console.log(title);
}
```

Parallel work is faster, but it also puts more load on the database or the
remote service. The app uses small groups and keeps writes short. Bun runs the
waiting work on its event loop, so one slow caller does not block the others.

## If something went wrong

**`Expected: Array [...], Received: Promise { ... }`**: the call is missing
`await`, or the test is not marked `async`.

**`UnhandledPromiseRejection`**: one of the calls failed and nothing caught it.
Add a `try`/`catch` around the await.

## Save this step

```console
$ git add src/async.ts tests/async.test.ts
$ git commit -m "Load task titles with promises"
```

Next, modules and packages organize files and dependencies.

Next: [modules and packages](/learn-ts-web/part-1/modules-and-packages/).
