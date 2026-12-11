---
title: The reference app
description: The stack, the routes, and the behaviors the finished todo app will have.
---

The book builds one app and grows it. This page is the map: the stack, the
routes, and the behaviors the finished app will have.

## The stack

| Concern | Choice |
|---|---|
| Runtime | Bun |
| Language | TypeScript |
| HTTP | Hono |
| HTML | Hono JSX, server rendered |
| UI | Tailwind CSS and shadcn-style components |
| Validation | Zod |
| Database | SQLite through `bun:sqlite` |
| ORM | Drizzle |
| Migrations | Drizzle Kit |
| Tests | `bun:test` and Hono's in-process request client |
| Production | Bun image, Compose, Caddy, GitHub Actions |

The app has no client framework. Hono JSX renders HTML on the server. A small
progressive script adds a theme switch, password reveal, and request-id copy.
The core flows work with JavaScript disabled.

The task filter is one small shared type:

<!-- verify: src/domain/models.ts -->
```ts title="src/domain/models.ts"
export type TaskFilter = 'all' | 'active' | 'done';
```

The web pages and the API both use that type, and both call the same task
service.

## What it looks like

The finished list has a create form, filters, and the same task data that the
API returns.

<figure class="book-shot">
<a href="/learn-ts-web/images/todo-desktop.png"><img src="/learn-ts-web/images/todo-desktop.png" alt="The todo app on a desktop browser" loading="lazy"></a>
<figcaption>The list, filters, counts, and create form.</figcaption>
</figure>

On a phone the same page stacks without horizontal scrolling.

<figure class="book-shot book-shot--phone">
<a href="/learn-ts-web/images/todo-mobile.png"><img src="/learn-ts-web/images/todo-mobile.png" alt="The todo app at a phone width" loading="lazy"></a>
<figcaption>The same page at 390 pixels wide.</figcaption>
</figure>

## The MPA routes

| Method | Path | What happens |
|---|---|---|
| GET | `/signup` | Show the signup form |
| POST | `/signup` | Create an account |
| GET | `/login` | Show the login form |
| POST | `/login` | Sign in |
| POST | `/logout` | Delete the session and return to login |
| GET/POST | `/forgot-password` | Request a reset link |
| GET/POST | `/reset-password/:token` | Set a new password with a single-use link |
| GET | `/tasks` | Your tasks; `?filter=all\|active\|done` narrows the list |
| POST | `/tasks` | Validate and create; redirect on success, `422` on bad input |
| POST | `/tasks/:id/toggle` | Flip done; redirect, or `404` |
| GET | `/tasks/:id/edit` | Show the edit form, or `404` |
| POST | `/tasks/:id` | Update the title; redirect, `422`, or `404` |
| GET | `/tasks/:id/delete` | Show the delete confirmation, or `404` |
| POST | `/tasks/:id/delete` | Delete after confirmation; redirect, or `404` |
| GET | `/tokens` | Create, list, and revoke API tokens |
| GET | `/health` | Answer `ok` so a container or proxy can poll it |

## The API routes

| Method | Path | What happens |
|---|---|---|
| GET | `/api/v1/tasks` | List your tasks as JSON |
| GET | `/api/v1/tasks/:id` | Read one task |
| POST | `/api/v1/tasks` | Create a task |
| PATCH | `/api/v1/tasks/:id` | Update a task |
| DELETE | `/api/v1/tasks/:id` | Delete a task |
| GET | `/api/docs` | Swagger UI for the API |
| GET | `/api/openapi.json` | OpenAPI 3.1 document |

The API uses `Authorization: Bearer <token>`. Tokens have `todos:read` and
`todos:write` scopes. The API and the web pages call the same services, and a
cross-interface test proves it.

The OpenAPI document is generated from the same Zod schemas. Swagger UI is
served from local files, so the strict script CSP still holds.

<figure class="book-shot">
<a href="/learn-ts-web/images/api-docs.png"><img src="/learn-ts-web/images/api-docs.png" alt="Swagger UI showing the todo API" loading="lazy"></a>
<figcaption>The API docs at `/api/docs`.</figcaption>
</figure>

## What “finished” means

The app proves that one user cannot touch another user's tasks, that a reset
link works once, that a form without a CSRF token is rejected, and that a
read-only token cannot write. The last part builds the image, deploys it, and
restores a backup.

The reference app lives in `reference/todo-web/` in the book's repository. The
book's checks run its tests and verify that the code quoted in each page still
matches.

Next: [how this book works](/learn-ts-web/start/how-this-book-works/).
