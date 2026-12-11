---
title: Iterators and generators
description: Lazy sequences, for-of, and a generator that yields task titles.
---

An array holds every value in memory. An iterator produces one value at a time.
That distinction matters when the source is large, when it is a database cursor,
or when the caller may stop early. A generator is a function that writes an
iterator with `yield`.

## New words

| Word | Meaning |
|---|---|
| iterable | a value a `for...of` loop can walk |
| iterator | an object with a `next()` method |
| generator | a function declared with `function*` |
| `yield` | hand one value to the caller and pause |
| lazy | compute a value only when it is needed |

## The behavior

`taskTitles` takes a list of tasks and yields each title. `take` walks any
iterable and stops after a count. A caller can stop a generator before the end
without building an array.

Write the test:

<!-- verify: repo:reference/first-typescript/tests/iterators.test.ts -->
```ts title="tests/iterators.test.ts"
import { expect, test } from 'bun:test';
import { take, taskTitles } from '../src/iterators';

test('a generator yields one title at a time', () => {
  expect([...taskTitles([{ title: 'A', done: false }, { title: 'B', done: true }])]).toEqual(['A', 'B']);
});

test('take stops after the requested count', () => {
  expect(take([1, 2, 3, 4], 2)).toEqual([1, 2]);
});
```

Add the generator and the helper:

<!-- verify: repo:reference/first-typescript/src/iterators.ts -->
```ts title="src/iterators.ts"
export type Task = { title: string; done: boolean };

export function* taskTitles(tasks: Task[]): Generator<string> {
  for (const task of tasks) yield task.title;
}

export function take<T>(items: Iterable<T>, count: number): T[] {
  const result: T[] = [];
  for (const item of items) {
    if (result.length >= count) break;
    result.push(item);
  }
  return result;
}
```

`Generator<string>` says the function yields strings. `Iterable<T>` accepts an
array, a generator, a `Set`, or another source. `take` does not call the source
more than it needs.

Run the tests:

```console
$ bun test tests/iterators.test.ts
2 pass
0 fail
```

The spread `[...taskTitles(tasks)]` collects a generator into an array for the
assertion. In app code you can pass the generator to `take` and never build the
full array.

## Generics

`take<T>` is a generic function. The `<T>` is a type parameter: the caller's
value decides it. `take([1, 2], 1)` has `T = number`; `take(['a'], 1)` has
`T = string`. The body works for both because it only reads and stores values.

## If something went wrong

**`Type 'Generator<string>' is not assignable to type 'string[]'`**: the
generator is not an array. Spread it, loop over it, or pass it to a function
that accepts an `Iterable`.

**`take is not a function`**: the import path is wrong, or the file has no
`export` before the function.

## Save this step

```console
$ git add src/iterators.ts tests/iterators.test.ts
$ git commit -m "Yield task titles with a generator"
```

Next, async and await keep the server responsive while work waits.

Next: [async and await](/learn-ts-web/part-1/async-and-await/).
