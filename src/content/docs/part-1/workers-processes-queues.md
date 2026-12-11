---
title: Workers, processes, and queues
description: Move work off the request path and keep a queue in order.
---

A web server should answer quickly. Some work is too slow for the request: a
large export, a batch import, or a CPU-heavy calculation. A worker thread, a
child process, or a queue moves that work away from the request.

## New words

| Word | Meaning |
|---|---|
| worker | a thread or process that runs work separately |
| process | a running program with its own memory |
| queue | a list where work waits in order |
| backpressure | slowing producers when consumers are behind |
| IPC | communication between processes |

## The behavior

A `TaskQueue` stores items and returns them in the order they arrived. The app
uses the same idea when it hands work to a worker or a background job.

Write the test:

<!-- verify: repo:reference/first-typescript/tests/queue.test.ts -->
```ts title="tests/queue.test.ts"
import { expect, test } from 'bun:test';
import { TaskQueue } from '../src/queue';

test('a queue hands work back in the order it arrived', () => {
  const queue = new TaskQueue<string>();
  queue.push('first');
  queue.push('second');
  expect(queue.size).toBe(2);
  expect(queue.shift()).toBe('first');
  expect(queue.shift()).toBe('second');
  expect(queue.shift()).toBeUndefined();
});
```

Add the queue:

<!-- verify: repo:reference/first-typescript/src/queue.ts -->
```ts title="src/queue.ts"
export class TaskQueue<T> {
  private readonly items: T[] = [];

  push(item: T): void {
    this.items.push(item);
  }

  shift(): T | undefined {
    return this.items.shift();
  }

  get size(): number {
    return this.items.length;
  }
}
```

`private` keeps the array inside the class. `shift` returns `T | undefined`
because an empty queue has no next item. That type forces the caller to handle
the empty case.

Run the test:

```console
$ bun test tests/queue.test.ts
1 pass
0 fail
```

The queue keeps the order, which is the contract the rest of the page uses.

## Threads, processes, and the app

A worker thread shares the process and can receive a value with `postMessage`.
A child process has separate memory and starts with `Bun.spawn`. A queue can be
in memory, in a database table, or in a service such as Redis.

The app uses a worker thread for a CPU-heavy export. It uses two Bun processes
on one Linux port to use two CPU cores. Both examples are in
`reference/todo-web/scripts/`; the worker receives data and does not open the
database, because SQLite is owned by the main process.

Start with a queue and one worker. Add more workers only when a measurement says
the queue is the limit. More workers also mean more memory, more connections, and
more chances for two writers to collide.

## If something went wrong

**`Cannot find module 'node:worker_threads'`**: the runtime is not Bun or Node.
The app uses Bun's built-in worker support.

**The queue grows forever**: the producer is faster than the consumer. Add a
limit, a batch size, or backpressure before the queue uses all memory.

## Save this step

```console
$ git add src/queue.ts tests/queue.test.ts
$ git commit -m "Add an in-order task queue"
```

Next, the app starts with its first real database test.

Next: [the first app test](/learn-ts-web/part-2/the-first-app-test/).
