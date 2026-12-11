#!/usr/bin/env bun
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { migrate } from 'drizzle-orm/bun-sqlite/migrator';
import { AppDatabase } from '../src/db';

const dir = await mkdtemp(join(tmpdir(), 'todo-cluster-check-'));
const path = join(dir, 'todos.db');
const database = new AppDatabase(path);
migrate(database.db, { migrationsFolder: join(import.meta.dir, '..', 'drizzle') });
database.close();

const probe = Bun.serve({ port: 0, fetch: () => new Response('ok') });
const port = probe.port;
probe.stop(true);

const env = {
  ...Bun.env,
  APP_ENV: 'test',
  PORT: String(port),
  DATABASE_PATH: path,
  BASE_URL: `http://127.0.0.1:${port}`,
  LOG_LEVEL: 'silent',
};

const workers = [0, 1].map(() =>
  Bun.spawn({
    cmd: [process.execPath, 'src/worker-server.ts'],
    cwd: join(import.meta.dir, '..'),
    env,
    stdout: Bun.env.CI ? 'inherit' : 'ignore',
    stderr: Bun.env.CI ? 'inherit' : 'ignore',
  }),
);

async function waitForServer(): Promise<void> {
  for (let attempt = 0; attempt < 200; attempt++) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/health`);
      if (response.ok) return;
    } catch {
      // The workers are still starting.
    }
    await Bun.sleep(50);
  }
  throw new Error('workers did not start');
}

type Jar = Map<string, string>;

function cookieHeader(jar: Jar): string {
  return [...jar.entries()].map(([name, value]) => `${name}=${value}`).join('; ');
}

function storeCookies(response: Response, jar: Jar): void {
  for (const cookie of response.headers.getSetCookie()) {
    const [pair] = cookie.split(';');
    if (!pair) continue;
    const index = pair.indexOf('=');
    if (index <= 0) continue;
    const name = pair.slice(0, index).trim();
    const value = pair.slice(index + 1);
    const lower = cookie.toLowerCase();
    if (lower.includes('max-age=0')) jar.delete(name);
    else jar.set(name, value);
  }
}

async function request(base: string, pathname: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`${base}${pathname}`, init);
}

async function form(
  base: string,
  pathname: string,
  fields: Record<string, string>,
  jar: Jar,
): Promise<Response> {
  const response = await request(base, pathname, {
    method: 'POST',
    body: new URLSearchParams(fields),
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      cookie: cookieHeader(jar),
    },
    redirect: 'manual',
  });
  storeCookies(response, jar);
  return response;
}

function tokenFrom(html: string): string {
  const match = /name="csrf_token" value="([^"]+)"/.exec(html);
  if (!match?.[1]) throw new Error('no CSRF token');
  return match[1];
}

try {
  await waitForServer();
  const base = `http://127.0.0.1:${port}`;
  const pids = new Set<string>();
  for (let attempt = 0; attempt < 60 && pids.size < 2; attempt++) {
    for (let i = 0; i < 4; i++) {
      const response = await request(base, '/health', { headers: { connection: 'close' } });
      const pid = response.headers.get('x-worker-pid');
      if (pid) pids.add(pid);
    }
    if (pids.size < 2) await Bun.sleep(100);
  }
  if (pids.size < 2) throw new Error(`expected two workers, saw ${pids.size}`);

  const jar: Jar = new Map();
  const signupPage = await request(base, '/signup');
  storeCookies(signupPage, jar);
  const signupToken = tokenFrom(await signupPage.text());
  const email = `cluster-${Date.now()}@example.com`;
  const signup = await form(
    base,
    '/signup',
    {
      email,
      password: 'correct horse battery staple',
      csrf_token: signupToken,
    },
    jar,
  );
  if (signup.status !== 303) throw new Error(`signup failed: ${signup.status}`);

  const loginPage = await request(base, '/login', { headers: { cookie: cookieHeader(jar) } });
  storeCookies(loginPage, jar);
  const loginToken = tokenFrom(await loginPage.text());
  const login = await form(
    base,
    '/login',
    {
      email,
      password: 'correct horse battery staple',
      csrf_token: loginToken,
      next: '/tasks',
    },
    jar,
  );
  if (login.status !== 303) throw new Error(`login failed: ${login.status}`);

  const tasksPage = await request(base, '/tasks', { headers: { cookie: cookieHeader(jar) } });
  storeCookies(tasksPage, jar);
  const taskToken = tokenFrom(await tasksPage.text());
  const created = await form(
    base,
    '/tasks',
    {
      title: 'Shared SQLite task',
      category: 'cluster',
      csrf_token: taskToken,
    },
    jar,
  );
  if (created.status !== 303) throw new Error(`task create failed: ${created.status}`);

  const read = await request(base, '/tasks', { headers: { cookie: cookieHeader(jar) } });
  const html = await read.text();
  if (!html.includes('Shared SQLite task')) throw new Error('task was not visible across workers');
  console.log(`cluster ok: pids ${[...pids].join(', ')}, shared SQLite task visible`);
} finally {
  for (const worker of workers) worker.kill();
  await rm(dir, { recursive: true, force: true });
}
