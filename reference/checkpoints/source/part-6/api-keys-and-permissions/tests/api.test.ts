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

async function createToken(write: boolean): Promise<string> {
  const token = await context.client.csrf('/tokens');
  const response = await context.client.postForm('/tokens', {
    name: write ? 'writer' : 'reader',
    ...(write ? { write: '1' } : {}),
    csrf_token: token,
  });
  expect(response.status).toBe(200);
  const html = await response.text();
  const match = /<code id="new-token"[^>]*>([^<]+)<\/code>/.exec(html);
  expect(match?.[1]).toBeTruthy();
  return match?.[1] as string;
}

test('the MPA creates a token and shows it once', async () => {
  const response = await context.client.get('/tokens');
  expect(response.status).toBe(200);
  expect(await response.text()).toContain('API tokens');
  const raw = await createToken(false);
  expect(raw.startsWith('todo_')).toBe(true);
  const after = await context.client.get('/tokens');
  const html = await after.text();
  expect(html).toContain('reader');
  expect(html).not.toContain(raw);
});

test('a read-only token can read but not write', async () => {
  const raw = await createToken(false);
  const list = await context.client.request('/api/v1/tasks', {
    headers: { authorization: `Bearer ${raw}` },
  });
  expect(list.status).toBe(200);
  expect(list.headers.get('set-cookie')).toBeNull();
  expect(await list.json()).toEqual([]);

  const created = await context.client.postJson('/api/v1/tasks', { title: 'API task' }, raw);
  expect(created.status).toBe(403);
  expect(await created.json()).toEqual({
    error: { code: 'forbidden', message: 'This token needs the todos:write permission.' },
  });
});

test('a write token can create, read, update, and delete', async () => {
  const raw = await createToken(true);
  const created = await context.client.postJson('/api/v1/tasks', { title: 'API task' }, raw);
  expect(created.status).toBe(201);
  const task = (await created.json()) as { id: number; title: string; done: boolean };
  expect(task.title).toBe('API task');
  expect(task.done).toBe(false);

  const list = await context.client.request('/api/v1/tasks', {
    headers: { authorization: `Bearer ${raw}` },
  });
  expect(((await list.json()) as Array<{ id: number }>).map((item) => item.id)).toEqual([task.id]);

  const updated = await context.client.request(`/api/v1/tasks/${task.id}`, {
    method: 'PATCH',
    headers: { authorization: `Bearer ${raw}`, 'content-type': 'application/json' },
    body: JSON.stringify({ title: 'Updated', category: 'api' }),
  });
  expect(updated.status).toBe(200);
  expect(((await updated.json()) as { title: string }).title).toBe('Updated');

  const deleted = await context.client.request(`/api/v1/tasks/${task.id}`, {
    method: 'DELETE',
    headers: { authorization: `Bearer ${raw}` },
  });
  expect(deleted.status).toBe(204);
  expect(await deleted.text()).toBe('');
});

test('missing, invalid, and revoked tokens fail', async () => {
  const missing = await context.client.get('/api/v1/tasks');
  expect(missing.status).toBe(401);
  const invalid = await context.client.request('/api/v1/tasks', {
    headers: { authorization: 'Bearer nope' },
  });
  expect(invalid.status).toBe(401);

  const raw = await createToken(true);
  const id = (context.db.sqlite.query('select id from api_tokens').get() as { id: number }).id;
  const csrf = await context.client.csrf('/tokens');
  const revoked = await context.client.postForm(`/tokens/${id}/revoke`, { csrf_token: csrf });
  expect(revoked.status).toBe(303);
  const after = await context.client.request('/api/v1/tasks', {
    headers: { authorization: `Bearer ${raw}` },
  });
  expect(after.status).toBe(401);
});

test('one user’s token cannot see another user’s tasks', async () => {
  const raw = await createToken(true);
  await context.client.postJson('/api/v1/tasks', { title: 'Ada task' }, raw);
  const other = await createTestContext();
  try {
    await signupAndLogin(other, 'grace@example.com', 'correct horse battery staple');
    const otherToken = await createTokenFor(other, true);
    const list = await other.client.request('/api/v1/tasks', {
      headers: { authorization: `Bearer ${otherToken}` },
    });
    expect(await list.json()).toEqual([]);
  } finally {
    await other.cleanup();
  }
});

async function createTokenFor(context: TestContext, write: boolean): Promise<string> {
  const token = await context.client.csrf('/tokens');
  const response = await context.client.postForm('/tokens', {
    name: write ? 'writer' : 'reader',
    ...(write ? { write: '1' } : {}),
    csrf_token: token,
  });
  const html = await response.text();
  return /<code id="new-token"[^>]*>([^<]+)<\/code>/.exec(html)![1]!;
}

test('the API returns 404 and 422 for missing and invalid tasks', async () => {
  const raw = await createToken(true);
  const missing = await context.client.request('/api/v1/tasks/999', {
    headers: { authorization: `Bearer ${raw}` },
  });
  expect(missing.status).toBe(404);
  const invalid = await context.client.postJson('/api/v1/tasks', { title: '' }, raw);
  expect(invalid.status).toBe(422);
  const patchMissing = await context.client.request('/api/v1/tasks/999', {
    method: 'PATCH',
    headers: { authorization: `Bearer ${raw}`, 'content-type': 'application/json' },
    body: JSON.stringify({ title: 'Nope' }),
  });
  expect(patchMissing.status).toBe(404);
  const deleteMissing = await context.client.request('/api/v1/tasks/999', {
    method: 'DELETE',
    headers: { authorization: `Bearer ${raw}` },
  });
  expect(deleteMissing.status).toBe(404);
});

test('the OpenAPI document describes the tasks API and bearer scheme', async () => {
  const response = await context.client.get('/api/openapi.json');
  expect(response.status).toBe(200);
  const doc = (await response.json()) as {
    info: { title: string };
    paths: Record<string, unknown>;
    servers: Array<{ url: string }>;
    components: { securitySchemes: { Bearer: { type: string; scheme: string } } };
  };
  expect(doc.info.title).toBe('Todo API');
  expect(doc.servers).toEqual([{ url: '/api' }]);
  expect(Object.keys(doc.paths)).toContain('/v1/tasks');
  expect(Object.keys(doc.paths)).toContain('/v1/tasks/{id}');
  expect(doc.components.securitySchemes.Bearer).toEqual({ type: 'http', scheme: 'bearer' });
});

test('the Swagger UI docs page loads self-hosted assets under the strict CSP', async () => {
  const response = await context.client.get('/api/docs');
  expect(response.status).toBe(200);
  const html = await response.text();
  expect(html).toContain('/static/swagger/swagger-ui-dist/swagger-ui-bundle.js');
  expect(html).toContain('/static/swagger/swagger-ui-dist/swagger-ui.css');
  expect(html).toContain('/static/swagger-init.js');
  expect(html).not.toContain('window.onload');
  expect(response.headers.get('content-security-policy')).toContain("script-src 'self'");
  expect(response.headers.get('content-security-policy')).toContain("'unsafe-inline'");

  const css = await context.client.get('/static/swagger/swagger-ui-dist/swagger-ui.css');
  expect(css.status).toBe(200);
  expect(css.headers.get('content-type')).toContain('text/css');
});

test('an invalid API body is a 422 with the error envelope', async () => {
  const raw = await createToken(true);
  const response = await context.client.postJson('/api/v1/tasks', { title: '' }, raw);
  expect(response.status).toBe(422);
  const body = (await response.json()) as { error: { code: string; message: string } };
  expect(body.error.code).toBe('invalid_input');
  expect(body.error.message).toBeTruthy();
});
