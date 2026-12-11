---
title: Background jobs
description: Cron, a job table, and a worker that does not touch SQLite.
---

Some work should not wait for a request: a nightly cleanup, a digest, or a large
export. The app can schedule it with `Bun.cron`, store a job row, or hand data to
a worker thread.

## Cron

```ts
Bun.cron('0 3 * * *', async () => {
  deleteExpiredSessions(db, Math.floor(Date.now() / 1000));
});
```

The callback runs on the schedule in the server process. It is simple for one
process and one host. A second process would run the same job twice; use a lock
or one designated worker.

## A job table

A `jobs` table with `id`, `kind`, `payload`, `status`, and `attempts` lets a
worker claim work in a transaction. The request inserts a row and returns; the
worker polls or receives a notification.

The app does not need a job table for the core flows. The reset mail is sent
inline because the console mailer is instant. A real provider would be a good
candidate for a job.

## A worker

```ts
const worker = new Worker(new URL('./worker-export.ts', import.meta.url));
worker.postMessage(tasks);
```

The worker receives data, does CPU work, and returns a result. Do not open the
same SQLite file from a worker thread; the main thread owns the database and
passes the rows it needs.

## Backpressure

A queue without a limit grows until memory runs out. Cap the queue, batch the
work, or slow the producer. A job table with a status and a retry count is
easier to inspect than an in-memory array.

## Failure

A job that fails should be retryable and visible. Record the error, increment the
attempt, and stop after a limit. The alternative is a silent queue that nobody
knows is stuck.
