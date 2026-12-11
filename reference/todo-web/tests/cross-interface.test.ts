import { afterEach, beforeEach, expect, test } from 'bun:test';
import { createTestContext, signupAndLogin, type TestContext } from './helpers';

let context: TestContext;

beforeEach(async () => {
  context = await createTestContext();
  await signupAndLogin(context);
});

afterEach(async () => {
  await context.cleanup();
});

async function writeToken(): Promise<string> {
  const csrf = await context.client.csrf('/tokens');
  const response = await context.client.postForm('/tokens', {
    name: 'cross-interface',
    write: '1',
    csrf_token: csrf,
  });
  const html = await response.text();
  const raw = /<code id="new-token"[^>]*>([^<]+)<\/code>/.exec(html)?.[1];
  if (!raw) throw new Error('no token');
  return raw;
}

test('a web task is visible through the API and an API task is visible on the web', async () => {
  const csrf = await context.client.csrf('/tasks');
  const createdOnWeb = await context.client.postForm('/tasks', {
    title: 'Made on the web',
    category: 'web',
    csrf_token: csrf,
  });
  expect(createdOnWeb.status).toBe(303);

  const token = await writeToken();
  const apiList = await context.client.request('/api/v1/tasks', {
    headers: { authorization: `Bearer ${token}` },
  });
  expect(apiList.status).toBe(200);
  const apiTasks = (await apiList.json()) as Array<{ title: string; id: number }>;
  expect(apiTasks.map((task) => task.title)).toContain('Made on the web');

  const createdOnApi = await context.client.postJson(
    '/api/v1/tasks',
    { title: 'Made through the API', category: 'api' },
    token,
  );
  expect(createdOnApi.status).toBe(201);
  const webPage = await (await context.client.get('/tasks')).text();
  expect(webPage).toContain('Made on the web');
  expect(webPage).toContain('Made through the API');
});
