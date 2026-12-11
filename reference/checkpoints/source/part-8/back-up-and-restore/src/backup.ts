import { Database } from 'bun:sqlite';
import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

export async function backupDatabase(source: string, target: string): Promise<void> {
  await mkdir(dirname(target), { recursive: true });
  const database = new Database(source);
  try {
    const escaped = target.replaceAll("'", "''");
    database.exec(`VACUUM INTO '${escaped}'`);
  } finally {
    database.close();
  }
}

if (import.meta.main) {
  const target = Bun.argv[2];
  if (!target) {
    console.error('usage: bun src/backup.ts <target.db>');
    process.exit(1);
  }
  const source = Bun.env.DATABASE_PATH ?? './todos.db';
  await backupDatabase(source, target);
  console.log(`backup written to ${target}`);
}
