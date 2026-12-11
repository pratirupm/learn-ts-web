---
title: The first app test
description: Create the project, the first migration, and a database you can test.
---

The book now builds one app. It starts as a single-user task list and grows into
an authenticated app with a JSON API. We do not start a second project later.
That choice gives us one database, one migration history, and one place where a
behavior lives.

## New words

| Word | Meaning |
|---|---|
| migration | a versioned change to the database schema |
| Drizzle Kit | the tool that generates and applies migrations |
| schema | the tables, columns, indexes, and constraints |
| service | code that holds a business rule, apart from HTTP |
| fixture | shared setup a test uses before it runs |

## Create the project

```console
$ bun init --yes todo-web
$ cd todo-web
$ mkdir -p src/db tests
$ bun add hono @hono/bun drizzle-orm zod
$ bun add --dev drizzle-kit @types/bun typescript @biomejs/biome
```

The project keeps its server code in `src/`, its database tests in `tests/`, and
its generated SQL in `drizzle/`. The lockfile records the exact versions.

Add the database config:

```ts title="drizzle.config.ts"
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  out: './drizzle',
  schema: './src/db/schema.ts',
  dialect: 'sqlite',
  dbCredentials: { url: './todos.db' },
});
```

The config names the schema, the migration folder, and the local database. Add
the scripts that the rest of the book calls:

```json title="package.json"
{
  "scripts": {
    "db:generate": "drizzle-kit generate",
    "db:migrate": "bun src/db/migrate.ts",
    "test": "bun test"
  }
}
```

`bun run db:generate` writes SQL from the schema; `bun run db:migrate` applies
it. The migration runner is a small file under `src/db/`.

## The first migration

The schema starts with a task table. Drizzle Kit reads `src/db/schema.ts` and
writes SQL. The first version of the table is small:

```ts title="src/db/schema.ts"
export const tasks = sqliteTable('tasks', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  category: text('category').notNull().default(''),
  done: integer('done', { mode: 'boolean' }).notNull().default(false),
  createdAt: integer('created_at').notNull(),
});
```

The imports come from `drizzle-orm/sqlite-core`. Later pages add the owner,
sessions, and tokens with migrations. The first migration creates the table:

```sql
CREATE TABLE `tasks` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `title` text NOT NULL,
  `category` text DEFAULT '' NOT NULL,
  `done` integer DEFAULT false NOT NULL,
  `created_at` integer NOT NULL
);
```

Make the change in the schema, then generate and apply it:

```console
$ bun run db:generate
$ bun run db:migrate
Migrations applied to ./todos.db
```

The runner opens the database, applies the pending files, and closes it:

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

The runner records the applied SQL in `__drizzle_migrations`. Running the
command again does nothing; the history is the source of truth.

## The database wrapper

`AppDatabase` owns one SQLite connection and sets the pragmas the app needs:
WAL mode, foreign keys, a busy timeout, and normal synchronous writes.

<!-- verify: src/db/index.ts -->
```ts title="src/db/index.ts"
export function openDatabase(path: string) {
  const sqlite = new Database(path);
  sqlite.exec('PRAGMA journal_mode = WAL;');
  sqlite.exec('PRAGMA foreign_keys = ON;');
  sqlite.exec('PRAGMA busy_timeout = 5000;');
  sqlite.exec('PRAGMA synchronous = NORMAL;');
  const db = drizzle({ client: sqlite, schema });
  return { sqlite, db };
}
```

The wrapper creates the connection once. Each test gets its own file; each
request uses the same connection in production. WAL lets a reader continue while
another connection writes.

## The behavior

A task can be stored and read back. The service owns the rule; the database
stores rows. Write the test first:

<!-- verify: tests/tasks-service.test.ts -->
```ts title="tests/tasks-service.test.ts"
test('create trims the title and category and stores defaults', () => {
  const task = context.services.tasks.create(userId, {
    title: '  Buy milk  ',
    category: ' errand ',
  });
  expect(task.title).toBe('Buy milk');
  expect(task.category).toBe('errand');
  expect(task.done).toBe(false);
  expect(context.services.tasks.list(userId).map((item) => item.id)).toEqual([task.id]);
  expect(context.services.tasks.counts(userId)).toEqual({ all: 1, active: 1, done: 0 });
});
```

The test helper creates a temporary database and applies every migration. The
user exists because the schema already has an owner column by the end of the
book; this test focuses on the task rule.

Run the suite:

```console
$ bun test tests/tasks-service.test.ts
3 pass
0 fail
```

The test passes because the service and the migration agree on the same table.
The next page makes the row and the TypeScript type meet in one place.

## Save this step

```console
$ git init
$ git add .
$ git commit -m "Add the task schema and first service test"
```

Next: [a task is data](/learn-ts-web/part-2/a-task-is-data/).
