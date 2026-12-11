---
title: Collections
description: Arrays, objects, and the array methods that replace most loops.
---

An app collects things: tasks, titles, counts. TypeScript uses arrays for an
ordered list and objects for named values. The array methods `map`, `filter`,
and `reduce` turn a list into another value without a manual index.

## New words

| Word | Meaning |
|---|---|
| array | an ordered list, written with `[]` |
| object | a value with named properties |
| `map` | create a new array by changing each item |
| `filter` | keep the items that match a test |
| `reduce` | turn a list into one value |
| type alias | a name for a type, written with `type` |

## The behavior

A list of tasks can be summarized as three counts: all, active, and done.
Another function returns the titles in order.

Write the test:

<!-- verify: repo:reference/first-typescript/tests/collections.test.ts -->
```ts title="tests/collections.test.ts"
import { expect, test } from 'bun:test';
import { summarize, titles } from '../src/collections';

test('counts all, active, and done tasks', () => {
  const tasks = [
    { title: 'Buy milk', done: false },
    { title: 'Send invoice', done: true },
    { title: 'Read', done: false },
  ];
  expect(summarize(tasks)).toEqual({ all: 3, active: 2, done: 1 });
});

test('maps tasks to titles without changing order', () => {
  expect(titles([{ title: 'B', done: false }, { title: 'A', done: true }])).toEqual(['B', 'A']);
});
```

Now add the types and functions:

<!-- verify: repo:reference/first-typescript/src/collections.ts -->
```ts title="src/collections.ts"
export type Task = {
  title: string;
  done: boolean;
};

export function summarize(tasks: Task[]): { all: number; active: number; done: number } {
  const done = tasks.filter((task) => task.done).length;
  return { all: tasks.length, done, active: tasks.length - done };
}

export function titles(tasks: Task[]): string[] {
  return tasks.map((task) => task.title);
}
```

`Task[]` means an array of `Task`. `filter` keeps the done tasks; `.length`
counts them. `map` creates a new array and leaves the original alone.

Run the tests:

```console
$ bun test tests/collections.test.ts
2 pass
0 fail
```

The two checks pass; the counts are the same values the page will show.

## Why not change the array in place?

A function that changes its input is harder to test and harder to use in two
places. `map` and `filter` return new arrays; the caller keeps the old one. The
app uses the same habit when it builds a page from task rows.

An object literal in a test is checked against the type. If the test omits
`done`, TypeScript reports the missing property before the test runs. An empty
array is still an array; the counts are zero, not a missing value. The page can
render its empty state without a special type.

## If something went wrong

**`Property 'done' does not exist`**: the array was declared without its type,
or the object has a different property name. Check the `Task` type.

**`Expected: 2, Received: 1`**: `filter` is keeping the wrong side of the
`done` check. Read the condition as a sentence.

## Save this step

```console
$ git add src/collections.ts tests/collections.test.ts
$ git commit -m "Summarize tasks with array methods"
```

Next, classes attach behavior to the data.

Next: [classes and data](/learn-ts-web/part-1/classes-and-data/).
