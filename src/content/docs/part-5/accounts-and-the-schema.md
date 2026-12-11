---
title: A task belongs to a user
description: Add users, give every task an owner, and backfill the old rows.
---

The first version has no accounts. A task row has a title and a done flag. The
next version adds a user, gives every task an owner, and keeps the old tasks by
assigning them to a migration user. The schema change is a migration, not a
manual edit to the live database.

## New words

| Word | Meaning |
|---|---|
| owner | the user a row belongs to |
| foreign key | a column that points at another table's primary key |
| backfill | fill a new column for rows that already exist |
| table rebuild | create a new table, copy rows, drop the old one |
| legacy data | rows created before the current schema |

## The migration

SQLite cannot add a `NOT NULL` foreign key to an existing table in one step. The
migration adds a nullable owner, backfills it, then rebuilds the task table with
the constraint.

<!-- verify: drizzle/0002_owner-not-null.sql -->
```sql title="drizzle/0002_owner-not-null.sql"
PRAGMA foreign_keys=OFF;--> statement-breakpoint
INSERT INTO `users` (`email`, `password_hash`, `created_at`)
SELECT 'legacy@localhost', '!disabled', 0
WHERE EXISTS (SELECT 1 FROM `tasks` WHERE `user_id` IS NULL);--> statement-breakpoint
UPDATE `tasks` SET `user_id` = (SELECT `id` FROM `users` WHERE `email` = 'legacy@localhost') WHERE `user_id` IS NULL;--> statement-breakpoint
CREATE TABLE `__new_tasks` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer NOT NULL,
	`title` text NOT NULL,
	`category` text DEFAULT '' NOT NULL,
	`done` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
```

The `WHERE EXISTS` clause creates the legacy user only when there is at least one
old task. The password hash is a disabled placeholder; nobody can log in as that
account. The table copy keeps the ids, titles, categories, and done flags.

## The behavior

The migration test applies the first two migrations, inserts an old task, applies
this migration, and checks the owner. It also applies every migration twice to
prove the history is repeatable.

```console
$ bun run app:migrate-check
migrations ok: 6 tables, 5 indexes, 7 applied, legacy ownership backfilled
```

The app has seven migrations by the end: tasks, users and owner, the not-null
owner, sessions, resets, tokens, and indexes. Each one can run on an empty
database.

## Why keep the old rows?

A migration that drops old tasks is short to write and hard to forgive. The
backfill keeps the data and gives it a clear owner. In a real product the legacy
user would need a real account or a support path; for the book it is a visible
example of a data migration.

## If something went wrong

**`FOREIGN KEY constraint failed`**: the copy ran before the users table existed,
or a task has no owner. Apply the users migration first.

**The migration runs twice and the table is missing**: the journal was edited by
hand. Let Drizzle Kit own the migration history.

## Save this step

```console
$ git add drizzle/ src/db/schema.ts
$ git commit -m "Add users and task ownership"
```

Next, signup hashes a password and creates the first account.

Next: [passwords and signup](/learn-ts-web/part-5/passwords-and-signup/).
