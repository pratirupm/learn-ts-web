---
title: Advanced async
description: The event loop, cancellation, streams, and backpressure.
---

`await` is the start of async, not the end. A server needs to cancel work when a
client disconnects, stream a large response, and stop reading when a consumer is
slow. Bun uses the Web platform for these tools.

## The event loop

JavaScript runs one task at a time on one thread. An `await` hands the thread
back to the event loop while the promise waits. A long CPU loop blocks every
other request. Move CPU work to a worker, not a promise.

## Parallel work

```ts
const [user, tasks] = await Promise.all([loadUser(id), loadTasks(id)]);
```

`Promise.all` starts both and rejects if either fails. `Promise.allSettled`
returns the outcome of each one when a partial success is useful.

## Cancellation

```ts
const controller = new AbortController();
const response = await fetch(url, { signal: controller.signal });
controller.abort();
```

An `AbortSignal` tells a fetch, a stream, or a timer to stop. A route can pass
`c.req.raw.signal` to a downstream call so a disconnected client stops the work.

## Streams

```ts
const stream = new ReadableStream({
  start(controller) {
    controller.enqueue(new TextEncoder().encode('hello'));
    controller.close();
  },
});
return new Response(stream);
```

A stream sends chunks instead of one body. A large file or a long report can
start before the whole value is ready.

## Backpressure

A stream has a queue. If the consumer is slower than the producer, the queue
grows. Respect the `pull` callback and do not enqueue without a limit.

## Timeouts

```ts
const signal = AbortSignal.timeout(5_000);
await fetch(url, { signal });
```

A timeout prevents one slow dependency from holding a request forever. A retry
needs a cap and a delay; an unlimited retry turns an outage into a loop.
