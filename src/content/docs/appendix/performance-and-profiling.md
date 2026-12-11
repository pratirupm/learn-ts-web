---
title: Performance and profiling
description: Measure the route, the query, and the process before changing them.
---

A performance change starts with a measurement. The app has three layers that can
be slow: the route and rendering, the SQLite query, and the process around them.

## Measure a request

```ts
const started = performance.now();
await next();
const duration = performance.now() - started;
```

The request log already records `duration_ms`. A p50 and a p99 matter more than
one fast request. Keep the slowest paths visible.

## Profile Bun

```console
$ bun --profile src/main.ts
```

The profiler writes a CPU profile. A flame graph shows whether the time is in
your code, SQLite, password hashing, or JSON. Do not guess from a single request.

## Query plans

```console
$ sqlite3 todos.db
sqlite> explain query plan
   ...> select * from tasks where user_id = 1 and done = 0 order by created_at desc;
```

An index on `(user_id, done)` helps the filter; the order may still need a sort.
The app's `tasks_user_id_done` index is there for the common list.

## Benchmark

```console
$ bun run app:write-bench
```

The benchmark uses 200 creates at concurrency 20. It compares one process with
two. The result is local, not a promise about a production host. Record the
machine, the Bun version, and the database state with the number.

## Budgets

- A local task query should stay under a few milliseconds.
- A page should render under 50 ms locally.
- The core app should ship no client JavaScript.
- A write should stay short; a long transaction blocks the single writer.

## What to change

Change the query or the index before adding a process. Change the process count
before replacing the database. Measure after each change, and keep the benchmark
in the repository so the next reader can repeat it.

## The trap

A faster laptop is not a faster server. A benchmark without a concurrency level
and a database size is a story, not a measurement.
