import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { migrate } from 'drizzle-orm/bun-sqlite/migrator';
import type { Hono } from 'hono';
import { type AppHandle, createApp } from '../src/app';
import { makeSettings, type Settings } from '../src/config';
import type { AppEnv } from '../src/context';
import { FakeMailer } from '../src/services/mailer';

const CSRF_RE = /name="csrf_token" value="([^"]+)"/;

export class TestClient {
  readonly cookies = new Map<string, string>();

  constructor(private readonly app: Hono<AppEnv>) {}

  async request(path: string, init: RequestInit = {}): Promise<Response> {
    const headers = new Headers(init.headers);
    if (this.cookies.size > 0) {
      headers.set(
        'cookie',
        [...this.cookies.entries()].map(([name, value]) => `${name}=${value}`).join('; '),
      );
    }
    const response = await this.app.request(path, { ...init, headers });
    const setCookies =
      typeof response.headers.getSetCookie === 'function'
        ? response.headers.getSetCookie()
        : response.headers.get('set-cookie')
          ? [response.headers.get('set-cookie') as string]
          : [];
    for (const cookie of setCookies) this.storeCookie(cookie);
    return response;
  }

  private storeCookie(header: string): void {
    const [pair, ...attrs] = header.split(';');
    if (!pair) return;
    const index = pair.indexOf('=');
    if (index <= 0) return;
    const name = pair.slice(0, index).trim();
    const value = pair.slice(index + 1);
    const lower = attrs.map((attr) => attr.trim().toLowerCase());
    const expired =
      lower.includes('max-age=0') ||
      lower.some((attr) => {
        if (!attr.startsWith('expires=')) return false;
        return Date.parse(attr.slice('expires='.length)) <= Date.now();
      });
    if (expired) this.cookies.delete(name);
    else this.cookies.set(name, value);
  }

  get(path: string): Promise<Response> {
    return this.request(path);
  }

  postForm(path: string, fields: Record<string, string>): Promise<Response> {
    return this.request(path, {
      method: 'POST',
      body: new URLSearchParams(fields),
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
    });
  }

  postJson(path: string, body: unknown, token?: string): Promise<Response> {
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (token) headers.authorization = `Bearer ${token}`;
    return this.request(path, { method: 'POST', body: JSON.stringify(body), headers });
  }

  async csrf(path = '/login'): Promise<string> {
    const response = await this.get(path);
    const html = await response.text();
    const match = CSRF_RE.exec(html);
    if (!match?.[1]) throw new Error(`No CSRF token in ${path}`);
    return match[1];
  }

  async login(email: string, password: string): Promise<Response> {
    const token = await this.csrf('/login');
    return this.postForm('/login', { email, password, csrf_token: token });
  }

  async signup(email: string, password: string): Promise<Response> {
    const token = await this.csrf('/signup');
    return this.postForm('/signup', { email, password, csrf_token: token });
  }
}

export type TestContext = AppHandle & {
  client: TestClient;
  mailer: FakeMailer;
  settings: Settings;
  now: { value: number };
  dir: string;
  cleanup: () => Promise<void>;
};

export async function createTestContext(overrides: Partial<Settings> = {}): Promise<TestContext> {
  const dir = await mkdtemp(join(tmpdir(), 'todo-web-test-'));
  const settings = makeSettings({ databasePath: join(dir, 'todos.db'), ...overrides });
  const mailer = new FakeMailer();
  const now = { value: 1_700_000_000_000 };
  const handle = createApp(settings, { mailer, now: () => now.value });
  migrate(handle.db.db, { migrationsFolder: './drizzle' });
  return {
    ...handle,
    client: new TestClient(handle.app),
    mailer,
    settings,
    now,
    dir,
    cleanup: async () => {
      handle.close();
      await rm(dir, { recursive: true, force: true });
    },
  };
}

export async function signupAndLogin(
  context: TestContext,
  email = 'ada@example.com',
  password = 'correct horse battery staple',
): Promise<void> {
  const signup = await context.client.signup(email, password);
  if (signup.status !== 303)
    throw new Error(`signup failed: ${signup.status} ${await signup.text()}`);
  const login = await context.client.login(email, password);
  if (login.status !== 303) throw new Error(`login failed: ${login.status} ${await login.text()}`);
}

export async function createTask(
  context: TestContext,
  title: string,
  category = '',
): Promise<string> {
  const token = await context.client.csrf('/tasks');
  const response = await context.client.postForm('/tasks', {
    title,
    category,
    csrf_token: token,
  });
  if (response.status !== 303) throw new Error(`create task failed: ${response.status}`);
  const page = await context.client.get('/tasks');
  return page.text();
}
