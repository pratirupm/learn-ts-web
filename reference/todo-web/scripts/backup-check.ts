#!/usr/bin/env bun
import { Database } from 'bun:sqlite';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { migrate } from 'drizzle-orm/bun-sqlite/migrator';
import { backupDatabase } from '../src/backup';
import { AppDatabase } from '../src/db';

const dir = await mkdtemp(join(tmpdir(), 'todo-backup-check-'));
const source = join(dir, 'todos.db');
const target = join(dir, 'backups', 'todos-check.db');
const database = new AppDatabase(source);
try {
  migrate(database.db, { migrationsFolder: join(import.meta.dir, '..', 'drizzle') });
  database.sqlite
    .query(
      "insert into users (email, password_hash, created_at) values ('backup@example.com', '!disabled', 0)",
    )
    .run();
  database.sqlite
    .query(
      "insert into tasks (user_id, title, category, done, created_at) values (1, 'backup me', '', 0, 0)",
    )
    .run();
  database.close();
  await backupDatabase(source, target);
  const backup = new Database(target, { readonly: true });
  try {
    const count = (backup.query('select count(*) as count from tasks').get() as { count: number })
      .count;
    const user = (backup.query('select email from users').get() as { email: string } | null)?.email;
    if (count !== 1 || user !== 'backup@example.com') {
      throw new Error('backup contents do not match');
    }
    console.log(`backup ok: ${count} task, user ${user}`);
  } finally {
    backup.close();
  }
} finally {
  await rm(dir, { recursive: true, force: true });
}
