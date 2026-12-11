---
title: PostgreSQL
description: What changes when SQLite is no longer the right database.
---

SQLite is a file with a server inside the process. PostgreSQL is a separate
server with a connection pool. The app's service layer does not change; the
driver, schema types, and migrations do.

## When to move

Move when the write rate outgrows one writer, when several app machines need the
same database, or when you need a feature SQLite does not have. Do not move only
because a benchmark on a laptop looked impressive.

## The driver

```ts
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

const client = postgres(process.env.DATABASE_URL!);
const db = drizzle({ client });
```

The Drizzle query builder is similar. The table helpers come from
`drizzle-orm/pg-core`, and types such as `serial`, `timestamp`, and `jsonb`
replace the SQLite helpers.

## Migrations

Drizzle Kit generates PostgreSQL SQL instead of SQLite SQL. The migration files
change; the rule that a migration is versioned and applied once does not.

## Transactions

PostgreSQL supports concurrent connections and real transactions across them.
The app's `AppDatabase` becomes a pool. The services still receive a database
handle; the transaction boundary is explicit.

## What stays

- The route and page structure.
- The service rules and ownership filters.
- The tests, with a different test database.
- The Zod schemas and API envelope.

## What changes

- Connection configuration and pooling.
- The database container or managed service.
- Backup and restore commands.
- The single-writer measurement in the “use every core” page.

A migration to PostgreSQL is a project, not a one-line change. Keep the queries
behind the query layer so the change has one home.
