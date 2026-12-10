import { Hono } from 'hono';
import type { AppEnv } from '../context';
import type { Task } from '../db/schema';
import { InvalidInput, NotFound } from '../domain/errors';
import { taskInputSchema, validationErrors } from '../domain/models';
import { TokenService } from '../services/tokens';

const api = new Hono<AppEnv>();

type ErrorBody = { error: { code: string; message: string } };

function errorBody(code: string, message: string): ErrorBody {
  return { error: { code, message } };
}

function taskOut(task: Task) {
  return {
    id: task.id,
    title: task.title,
    category: task.category,
    done: task.done,
    created_at: task.createdAt,
  };
}

function bearer(c: { req: { header: (name: string) => string | undefined } }): string | undefined {
  const value = c.req.header('authorization');
  if (!value) return undefined;
  const match = /^Bearer\s+(.+)$/i.exec(value);
  return match?.[1]?.trim();
}

api.use('/v1/*', async (c, next) => {
  const token = c.get('services').tokens.verify(bearer(c));
  if (!token) {
    c.header('WWW-Authenticate', 'Bearer');
    return c.json(errorBody('unauthorized', 'A valid bearer token is required.'), 401);
  }
  const needed = c.req.method === 'GET' || c.req.method === 'HEAD' ? 'todos:read' : 'todos:write';
  if (!TokenService.hasScope(token.token, needed)) {
    return c.json(errorBody('forbidden', `This token needs the ${needed} permission.`), 403);
  }
  c.set('apiUser', token.user);
  c.set('apiToken', token.token);
  await next();
});

api.get('/v1/tasks', (c) => {
  const user = c.get('apiUser');
  const tasks = c.get('services').tasks.list(user.id, 'all');
  return c.json(tasks.map(taskOut));
});

api.get('/v1/tasks/:id', (c) => {
  const user = c.get('apiUser');
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) {
    return c.json(errorBody('not_found', 'That task does not exist.'), 404);
  }
  try {
    return c.json(taskOut(c.get('services').tasks.get(user.id, id)));
  } catch (error) {
    if (error instanceof NotFound) return c.json(errorBody('not_found', error.message), 404);
    throw error;
  }
});

api.post('/v1/tasks', async (c) => {
  const user = c.get('apiUser');
  const body = await c.req.json().catch(() => null);
  const parsed = taskInputSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      errorBody(
        'invalid_input',
        Object.values(validationErrors(parsed.error))[0] ?? 'Invalid task.',
      ),
      422,
    );
  }
  try {
    const task = c.get('services').tasks.create(user.id, parsed.data);
    return c.json(taskOut(task), 201);
  } catch (error) {
    if (error instanceof InvalidInput) {
      return c.json(errorBody('invalid_input', error.message), 422);
    }
    throw error;
  }
});

api.patch('/v1/tasks/:id', async (c) => {
  const user = c.get('apiUser');
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) {
    return c.json(errorBody('not_found', 'That task does not exist.'), 404);
  }
  const body = await c.req.json().catch(() => null);
  const parsed = taskInputSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      errorBody(
        'invalid_input',
        Object.values(validationErrors(parsed.error))[0] ?? 'Invalid task.',
      ),
      422,
    );
  }
  try {
    return c.json(taskOut(c.get('services').tasks.update(user.id, id, parsed.data)));
  } catch (error) {
    if (error instanceof NotFound) return c.json(errorBody('not_found', error.message), 404);
    if (error instanceof InvalidInput) {
      return c.json(errorBody('invalid_input', error.message), 422);
    }
    throw error;
  }
});

api.delete('/v1/tasks/:id', (c) => {
  const user = c.get('apiUser');
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) {
    return c.json(errorBody('not_found', 'That task does not exist.'), 404);
  }
  try {
    c.get('services').tasks.remove(user.id, id);
    return c.body(null, 204);
  } catch (error) {
    if (error instanceof NotFound) return c.json(errorBody('not_found', error.message), 404);
    throw error;
  }
});

api.notFound((c) => c.json(errorBody('not_found', 'That API route does not exist.'), 404));

export { api as apiRoutes };
