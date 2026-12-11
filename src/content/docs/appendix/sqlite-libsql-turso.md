---
title: SQLite, libSQL, and Turso
description: The single-writer model, WAL, embedded replicas, and local MVCC.
---

SQLite is the default because it is a file with no server. A single process can
open it, write it, and back it up. When more concurrency is needed, the names
libSQL and Turso appear. They are related, but they are not the same thing.

## SQLite

SQLite allows many readers and one writer at a time. WAL mode lets a reader
continue while a writer appends. The app uses a busy timeout and short writes.
The single writer is a throughput limit, not a correctness bug.

The app's cluster runs several processes over one file. Reads scale; writes wait
for the lock. The write benchmark shows where the limit starts to matter.

## libSQL

libSQL is a fork of SQLite with embedded replicas and remote connections. A local
libSQL file still uses SQLite's single-writer model. An embedded replica reads
locally and sends writes to a remote primary. It is a good fit for read-heavy
edge apps; it does not make local writes concurrent.

## Turso Database

Turso Database is a Rust rewrite of SQLite with a local MVCC mode. `PRAGMA
journal_mode = 'mvcc'` and `BEGIN CONCURRENT` let several write transactions make
progress in one process. Conflicts are detected at the row level and the loser
retries.

The local engine is single-process. A second OS process cannot open the same file
in MVCC mode, and multi-process access is experimental and incompatible with
MVCC. A worker thread should not open its own connection to the same file; the
main process owns it.

## Turso Cloud

A remote Turso database can be reached over HTTP from several app processes. The
concurrent-write feature is a hosted preview. That is the path for multi-process
writers, and it is a different deployment shape from a local file.

## Choosing

- One small app, one host, low write rate: SQLite.
- Read-heavy edge app with a remote primary: libSQL embedded replica.
- One process that needs concurrent local write transactions: Turso Database.
- Several app processes that must write: a server database or the hosted Turso
  service.

The app keeps SQLite and measures. The names are useful, but the workload decides.
