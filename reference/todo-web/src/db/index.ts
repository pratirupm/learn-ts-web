import { Database } from 'bun:sqlite';
import { drizzle } from 'drizzle-orm/bun-sqlite';
import * as schema from './schema';

export function openDatabase(path: string) {
  const sqlite = new Database(path);
  sqlite.exec('PRAGMA journal_mode = WAL;');
  sqlite.exec('PRAGMA foreign_keys = ON;');
  sqlite.exec('PRAGMA busy_timeout = 5000;');
  sqlite.exec('PRAGMA synchronous = NORMAL;');
  const db = drizzle({ client: sqlite, schema });
  return { sqlite, db };
}

export type AppDb = ReturnType<typeof openDatabase>['db'];

export class AppDatabase {
  readonly sqlite: Database;
  readonly db: AppDb;

  constructor(path: string) {
    const opened = openDatabase(path);
    this.sqlite = opened.sqlite;
    this.db = opened.db;
  }

  close(): void {
    this.sqlite.close();
  }
}
