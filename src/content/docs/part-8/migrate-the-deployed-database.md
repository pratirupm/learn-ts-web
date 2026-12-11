---
title: Migrate the deployed database
description: Apply the same migrations to the volume before the new app starts.
---

A deploy is two changes: the files and the schema. The files can roll forward
with a new image; the schema needs the migration runner. Run the migrations
against the volume before the new app process starts serving.

## New words

| Word | Meaning |
| --- | --- |
| one-off container | a container that runs once and exits |
| volume | persistent storage outside a container's filesystem |
| forward-only | migrations only move the schema ahead |
| rollback | return to a previous app version |
| backup-first | copy the database before a schema change |

## The runner

The migration script opens the database from `DATABASE_PATH`, applies every
pending SQL file, and closes the connection.

<!-- verify: src/db/migrate.ts -->
```ts title="src/db/migrate.ts"
import { migrate } from 'drizzle-orm/bun-sqlite/migrator';
import { loadSettings } from '../config';
import { AppDatabase } from './index';

const settings = loadSettings();
const database = new AppDatabase(settings.databasePath);
try {
  migrate(database.db, { migrationsFolder: './drizzle' });
  console.log(`Migrations applied to ${settings.databasePath}`);
} finally {
  database.close();
}
```

The image contains `drizzle/`, so the same command works on a laptop or a
container. Drizzle's migrator records applied files in `__drizzle_migrations`.

## Run it on the volume

```console
$ podman run --rm \
    --env-file deploy/.env \
    --volume todo-web_todo-data:/data \
    ghcr.io/owner/todo-web:v1 \
    bun src/db/migrate.ts
Migrations applied to /data/todos.db
```

The `--rm` container exits after the migration. The app container starts after
the schema is ready. A migration failure stops the deploy before a new process
serves a half-migrated database.

## Test the history

```console
$ bun run app:migrate-check
migrations ok: 6 tables, 5 indexes, 7 applied, legacy ownership backfilled
```

The check applies every migration to a fresh database, applies them again, and
also runs the old-task backfill against a legacy table. A migration that only
works on an empty database fails here.

## Back up first

A forward-only migration cannot be undone by running it backward. Before a
deploy, copy the database. The deploy script calls the backup helper when the
volume already exists. Restore the copy only after stopping the app.

## If something went wrong

**`table already exists`**: the migration table was reset, but the live schema
was not. Do not delete the history; restore a backup and investigate.

**The app starts before the migration**: the deploy steps are in the wrong
order. Run the one-off migration first, then start the app.

## Save this step

```console
$ git add src/db/migrate.ts deploy/deploy.sh
$ git commit -m "Run migrations before the app starts"
```

Next, package the app as a small Bun image.

Next: [build a Bun image](/learn-ts-web/part-8/build-a-bun-image/).
