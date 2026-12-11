# Performance

The app is small. The numbers below are measurements from the pinned toolchain,
not guesses.

## Measured in Milestones 1 and 2

- **Two Bun processes, one port.** On Linux, `reusePort: true` let two Bun
  processes listen on port 3210. Eight new `curl` connections to `/health` split
  3 and 5 across the two pids. `ss` showed both listeners.
- **Shared SQLite across processes.** A signup, login, and task creation went
  through the two-process cluster; a later request read the task back. WAL mode
  and the busy timeout let the processes share the file.
- **Worker export.** A Bun worker compressed 10,000 tasks: 752,789 JSON bytes
  became 51,184 gzip bytes. The worker received data from the main thread and
  did not open the database.
- **Write benchmark.** 200 creates at concurrency 20: 1 process sustained about
  2,099 requests per second; 2 processes about 2,617 requests per second. The
  run wrote 400 tasks and both processes used the same SQLite file. This is a
  local measurement, not a promise; the single writer still serializes commits.
- **App tests.** 47 tests finished in about 0.7 seconds on the development
  machine.
- **Book build.** The 69-page site build finished in about 1.5 seconds.

## Budgets

- A local task query should stay under a few milliseconds.
- A page should render under 50 ms locally.
- The app should ship no client JavaScript for the core flows. The only script
  is the progressive enhancement file.
- The Tailwind stylesheet is built once; the app serves a static file.
- The API should answer a small CRUD request without a client-visible delay.

## What scales

- **Reads** scale across Bun processes through WAL.
- **CPU work** scales across worker threads; workers do not touch SQLite.
- **Writes** serialize behind SQLite's write lock. The measurement matters:
  short writes are fine for this app; a write-heavy workload needs a queue,
  batching, or a database with concurrent writers.

The "Use every core" chapter will add the full benchmark: one process vs N
processes, a read route vs a write route, and a worker pool vs the main thread.

## Caveat

`reusePort` is a Linux feature. macOS and Windows ignore the flag, so a laptop
benchmark and a Linux deploy are not the same measurement.
