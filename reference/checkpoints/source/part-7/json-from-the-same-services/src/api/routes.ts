import { SwaggerUI } from '@hono/swagger-ui';
import { createRoute, OpenAPIHono } from '@hono/zod-openapi';
import type { AppEnv } from '../context';
import type { Task } from '../db/schema';
import { InvalidInput, NotFound } from '../domain/errors';
import { TokenService } from '../services/tokens';
import { ErrorOut, TaskCreateIn, TaskIdParam, TaskOut, TaskUpdateIn } from './schemas';

type ErrorBody = { error: { code: string; message: string } };

function errorBody(code: string, message: string): ErrorBody {
  return { error: { code, message } };
}

function taskOut(task: Task): {
  id: number;
  title: string;
  category: string;
  done: boolean;
  created_at: number;
} {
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

const api = new OpenAPIHono<AppEnv>({
  defaultHook: (result, c) => {
    if (!result.success) {
      const message = result.error.issues[0]?.message ?? 'Invalid request.';
      return c.json(errorBody('invalid_input', message), 422);
    }
  },
});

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

api.openAPIRegistry.registerComponent('securitySchemes', 'Bearer', {
  type: 'http',
  scheme: 'bearer',
});

const security = [{ Bearer: [] }];
const errorResponse = (description: string) => ({
  content: { 'application/json': { schema: ErrorOut } },
  description,
});

const listTasks = createRoute({
  method: 'get',
  path: '/v1/tasks',
  tags: ['tasks'],
  security,
  responses: {
    200: {
      content: { 'application/json': { schema: TaskOut.array() } },
      description: 'Your tasks',
    },
    401: errorResponse('Missing or invalid token'),
    403: errorResponse('Missing scope'),
  },
});

api.openapi(listTasks, (c) => {
  const user = c.get('apiUser');
  const tasks = c.get('services').tasks.list(user.id, 'all');
  return c.json(tasks.map(taskOut), 200);
});

const getTask = createRoute({
  method: 'get',
  path: '/v1/tasks/{id}',
  tags: ['tasks'],
  security,
  request: { params: TaskIdParam },
  responses: {
    200: {
      content: { 'application/json': { schema: TaskOut } },
      description: 'One task',
    },
    401: errorResponse('Missing or invalid token'),
    403: errorResponse('Missing scope'),
    404: errorResponse('Task not found'),
  },
});

api.openapi(getTask, (c) => {
  const user = c.get('apiUser');
  const { id } = c.req.valid('param');
  try {
    return c.json(taskOut(c.get('services').tasks.get(user.id, id)), 200);
  } catch (error) {
    if (error instanceof NotFound) return c.json(errorBody('not_found', error.message), 404);
    throw error;
  }
});

const createTask = createRoute({
  method: 'post',
  path: '/v1/tasks',
  tags: ['tasks'],
  security,
  request: {
    body: {
      content: { 'application/json': { schema: TaskCreateIn } },
      required: true,
    },
  },
  responses: {
    201: {
      content: { 'application/json': { schema: TaskOut } },
      description: 'Created task',
    },
    401: errorResponse('Missing or invalid token'),
    403: errorResponse('Missing scope'),
    422: errorResponse('Invalid task'),
  },
});

api.openapi(createTask, (c) => {
  const user = c.get('apiUser');
  const body = c.req.valid('json');
  try {
    const task = c.get('services').tasks.create(user.id, body);
    return c.json(taskOut(task), 201);
  } catch (error) {
    if (error instanceof InvalidInput) {
      return c.json(errorBody('invalid_input', error.message), 422);
    }
    throw error;
  }
});

const updateTask = createRoute({
  method: 'patch',
  path: '/v1/tasks/{id}',
  tags: ['tasks'],
  security,
  request: {
    params: TaskIdParam,
    body: {
      content: { 'application/json': { schema: TaskUpdateIn } },
      required: true,
    },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: TaskOut } },
      description: 'Updated task',
    },
    401: errorResponse('Missing or invalid token'),
    403: errorResponse('Missing scope'),
    404: errorResponse('Task not found'),
    422: errorResponse('Invalid task'),
  },
});

api.openapi(updateTask, (c) => {
  const user = c.get('apiUser');
  const { id } = c.req.valid('param');
  const body = c.req.valid('json');
  try {
    return c.json(taskOut(c.get('services').tasks.update(user.id, id, body)), 200);
  } catch (error) {
    if (error instanceof NotFound) return c.json(errorBody('not_found', error.message), 404);
    if (error instanceof InvalidInput) {
      return c.json(errorBody('invalid_input', error.message), 422);
    }
    throw error;
  }
});

const deleteTask = createRoute({
  method: 'delete',
  path: '/v1/tasks/{id}',
  tags: ['tasks'],
  security,
  request: { params: TaskIdParam },
  responses: {
    204: { description: 'Deleted' },
    401: errorResponse('Missing or invalid token'),
    403: errorResponse('Missing scope'),
    404: errorResponse('Task not found'),
  },
});

api.openapi(deleteTask, (c) => {
  const user = c.get('apiUser');
  const { id } = c.req.valid('param');
  try {
    c.get('services').tasks.remove(user.id, id);
    return c.body(null, 204);
  } catch (error) {
    if (error instanceof NotFound) return c.json(errorBody('not_found', error.message), 404);
    throw error;
  }
});

api.doc('/openapi.json', {
  openapi: '3.1.0',
  info: {
    title: 'Todo API',
    version: '1.0.0',
    description: 'The JSON interface to the same task service as the web pages.',
  },
  servers: [{ url: '/api' }],
});

const docsCsp =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'self'";

api.get('/docs', (c) => {
  const body = SwaggerUI({
    url: '/api/openapi.json',
    baseUrl: '/static/swagger',
    manuallySwaggerUIHtml: (asset) => `
      <div id="swagger-ui"></div>
      ${asset.css.map((href) => `<link rel="stylesheet" href="${href}" />`).join('')}
      ${asset.js.map((src) => `<script src="${src}"></script>`).join('')}
      <script src="/static/swagger-init.js"></script>
    `,
  });
  const page = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Todo API docs</title>
  </head>
  <body>${body}</body>
</html>`;
  const response = c.html(page);
  response.headers.set('Content-Security-Policy', docsCsp);
  return response;
});

api.notFound((c) => c.json(errorBody('not_found', 'That API route does not exist.'), 404));

export { api as apiRoutes };
