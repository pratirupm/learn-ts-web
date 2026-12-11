#!/usr/bin/env bun
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { migrate } from 'drizzle-orm/bun-sqlite/migrator';
import { AppDatabase } from '../src/db';
import { insertUser } from '../src/db/queries/users';
import { TokenService } from '../src/services/tokens';

const dir = await mkdtemp(join(tmpdir(), 'todo-write-bench-'));
const path = join(dir, 'todos.db');
const database = new AppDatabase(path);
migrate(database.db, { migrationsFolder: join(import.meta.dir, '..', 'drizzle') });
const user = insertUser(database.db, {
  email: 'bench@example.com',
  passwordHash: '!disabled',
  createdAt: 0,
});
const token = new TokenService(database).create(user.id, { name: 'bench', write: true }).raw;
database.close();

const probe = Bun.serve({ port: 0, fetch: () => new Response('ok') });
const port = probe.port;
probe.stop(true);
const base = `http://127.0.0.1:${port}`;
const requests = 200;
const concurrency = 20;

async function waitForServer(): Promise<void> {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      if ((await fetch(`${base}/health`)).ok) return;
    } catch {
      // still starting
    }
    await Bun.sleep(50);
  }
  throw new Error('workers did not start');
}

async function run(workerCount: number): Promise<{ rps: number; pids: Set<string> }> {
  const workers = Array.from({ length: workerCount }, () =>
    Bun.spawn({
      cmd: [process.execPath, 'src/worker-server.ts'],
      cwd: join(import.meta.dir, '..'),
      env: {
        ...Bun.env,
        APP_ENV: 'test',
        PORT: String(port),
        DATABASE_PATH: path,
        BASE_URL: base,
        LOG_LEVEL: 'silent',
      },
      stdout: 'ignore',
      stderr: 'ignore',
    }),
  );
  try {
    await waitForServer();
    const pids = new Set<string>();
    let next = 0;
    const started = performance.now();
    const sender = async () => {
      while (next < requests) {
        const index = next++;
        const response = await fetch(`${base}/api/v1/tasks`, {
          method: 'POST',
          headers: {
            authorization: `Bearer ${token}`,
            'content-type': 'application/json',
            connection: 'close',
          },
          body: JSON.stringify({ title: `Bench task ${index}`, category: 'bench' }),
        });
        if (response.status !== 201) {
          throw new Error(`write failed: ${response.status} ${await response.text()}`);
        }
        const pid = response.headers.get('x-worker-pid');
        if (pid) pids.add(pid);
      }
    };
    await Promise.all(Array.from({ length: concurrency }, sender));
    const elapsed = (performance.now() - started) / 1000;
    return { rps: requests / elapsed, pids };
  } finally {
    for (const worker of workers) worker.kill();
    await Promise.all(workers.map((worker) => worker.exited));
  }
}

try {
  const one = await run(1);
  const two = await run(2);
  const total = (
    new AppDatabase(path).sqlite.query('select count(*) as count from tasks').get() as {
      count: number;
    }
  ).count;
  console.log(`write benchmark: ${requests} creates, concurrency ${concurrency}`);
  console.log(`1 process: ${one.rps.toFixed(0)} req/s (${[...one.pids].length} worker)`);
  console.log(`2 processes: ${two.rps.toFixed(0)} req/s (${[...two.pids].length} workers)`);
  console.log(`tasks after both runs: ${total}`);
} finally {
  await rm(dir, { recursive: true, force: true });
}
