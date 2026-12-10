#!/usr/bin/env bun
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { migrate } from 'drizzle-orm/bun-sqlite/migrator';
import { AppDatabase } from '../src/db';

const dir = await mkdtemp(join(tmpdir(), 'todo-migrate-check-'));
const path = join(dir, 'todos.db');
const database = new AppDatabase(path);
const migrationsFolder = join(import.meta.dir, '..', 'drizzle');

function names(type: 'table' | 'index'): string[] {
  return (
    database.sqlite
      .query(
        `select name from sqlite_master where type = ? and name not like 'sqlite_%' order by name`,
      )
      .all(type) as Array<{ name: string }>
  ).map((row) => row.name);
}

try {
  migrate(database.db, { migrationsFolder });
  const requiredTables = ['api_tokens', 'password_resets', 'sessions', 'tasks', 'users'];
  const tables = names('table');
  for (const table of requiredTables) {
    if (!tables.includes(table)) throw new Error(`missing table: ${table}`);
  }
  const indexes = names('index');
  for (const index of ['tasks_user_id_done', 'sessions_token_hash', 'api_tokens_token_hash']) {
    if (!indexes.includes(index)) throw new Error(`missing index: ${index}`);
  }
  const firstCount = (
    database.sqlite.query('select count(*) as count from __drizzle_migrations').get() as {
      count: number;
    }
  ).count;
  migrate(database.db, { migrationsFolder });
  const secondCount = (
    database.sqlite.query('select count(*) as count from __drizzle_migrations').get() as {
      count: number;
    }
  ).count;
  if (firstCount !== secondCount) throw new Error('migrations are not idempotent');
  console.log(
    `migrations ok: ${tables.length} tables, ${indexes.length} indexes, ${firstCount} applied`,
  );
} finally {
  database.close();
  await rm(dir, { recursive: true, force: true });
}
