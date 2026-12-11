---
title: Use every core
description: Run one Bun process per core, share SQLite through WAL, and measure the write path.
---

A single `Bun.serve` process runs its JavaScript on one thread. A machine with
four cores can still answer four requests at once if four processes share the
port. Linux `SO_REUSEPORT` lets them bind the same port and lets the kernel
balance new connections.

## New words

| Word | Meaning |
| --- | --- |
| `reusePort` | let several processes bind the same port |
| worker process | a separate OS process with its own memory |
| WAL | SQLite's write-ahead log, which lets readers continue |
| single writer | SQLite allows one write transaction at a time |
| load balance | spread connections across processes |

## The cluster script

<!-- verify: src/cluster.ts -->
```ts title="src/cluster.ts"
import { loadSettings } from './config';

const settings = loadSettings();
const count = Number(Bun.env.WEB_CONCURRENCY ?? navigator.hardwareConcurrency);
if (!Number.isInteger(count) || count < 1) {
  throw new Error('WEB_CONCURRENCY must be a positive integer.');
}

const children = Array.from({ length: count }, () =>
  Bun.spawn({
    cmd: [process.execPath, 'src/worker-server.ts'],
    env: { ...Bun.env },
    stdout: 'inherit',
    stderr: 'inherit',
  }),
);

console.log(`cluster: ${count} Bun processes on ${settings.baseUrl} (pid ${process.pid})`);

const shutdown = () => {
  for (const child of children) child.kill();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
await Promise.all(children.map((child) => child.exited));
```

Each child opens its own SQLite connection in WAL mode. The app does not share a
`Database` object across processes. The read path scales; the write path still
waits for the single writer lock.

## Measure it

```console
$ bun run app:cluster-check
cluster ok: two worker pids, shared SQLite task visible
```

The check starts two workers on one port, sends new health connections, collects
two different process ids, creates a task through one worker, and reads it back.
A later request shows the same task, so the SQLite file is shared.

The write benchmark uses 200 creates at concurrency 20:

```console
$ bun run app:write-bench
1 process: 2099 req/s (1 worker)
2 processes: 2617 req/s (2 workers)
tasks after both runs: 400
```

The second process helps because the work includes JavaScript, JSON, token
lookup, and a short write. It does not make SQLite multi-writer. A write-heavy
workload will flatten, and a hot row will still serialize.

## Offload CPU work

A CPU-heavy export belongs in a worker thread, not the request thread. The
worker receives data through `postMessage` and returns a result. It does not open
the database; the main thread owns SQLite. The app's worker export check
compresses 10,000 tasks and shows the bytes before and after.

## When to stop

Add processes until the measurement stops improving. Watch CPU, memory, write
latency, and error rate. A second process doubles the memory and the database
connections; it is not free.

If writes become the bottleneck, options include a writer queue, batching,
sharding by user, or a database with concurrent writers. The book keeps SQLite
because the app is small and the single writer is measurable. The point is to
measure before changing the storage.

## If something went wrong

**Only one process listens**: `reusePort` is a Linux feature. macOS and Windows
ignore it, and the second bind fails.

**Two workers cannot open the file**: the database path is read-only, or another
process holds an exclusive lock. Use WAL and a writable volume.

**The benchmark is slower with two processes**: the SQLite write lock, a busy
volume, or too few client connections. Measure before adding workers.

## Save this step

```console
$ git add src/cluster.ts src/worker-server.ts
$ git commit -m "Run one Bun process per core"
```

The app is built, tested, deployed, backed up, and measured. The appendices hold
the reference material for the next project.

Next: [commands](/learn-ts-web/appendix/commands/).
