---
title: What you will build
description: One Bun app with a server-rendered MPA, a JSON API, accounts, and a production stack.
---

The app is a private todo list. You sign up, log in, and add a task with a form.
The server validates it, stores it, and redirects back to your list. You can
tick a task done, edit its title, filter the list, and delete it. Another account
cannot see or change your tasks.

The same app also has a JSON API. A script with a bearer token can list, create,
update, and delete the same tasks. Both the web page and the API call the same
service functions. There is no second app and no copied project.

Parts 2–7 build the app. Part 8 runs it in a Bun container behind Caddy, with
database migrations, structured logs, GitHub Actions, image publishing, an SSH
deploy, and backups.

Every primary action is a form submission or a link, every successful change
ends in a redirect, and every page is rendered on the server. A small
progressive script adds a theme switch, password reveal, and request-id copy;
the app still works with JavaScript disabled.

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
| POST | `/tasks/:id/toggle` | Flip done; redirect, or `404` if the id is missing |
| GET | `/tasks/:id/edit` | Show the edit form, or `404` |
| POST | `/tasks/:id` | Update the title; redirect, `422`, or `404` |
| GET | `/tasks/:id/delete` | Show the delete confirmation, or `404` |
| POST | `/tasks/:id/delete` | Delete after confirmation; redirect, or `404` |
| GET | `/tokens` | Create, list, and revoke API tokens |
| GET | `/health` | Answer `ok` so a container or proxy can poll it |

## The stack

| Concern | Choice |
|---|---|
| Language | TypeScript 6 |
| Runtime and package manager | Bun 1.4 |
| HTTP | Hono 5 on `Bun.serve` |
| HTML | Hono JSX, server rendered |
| UI | Tailwind CSS 4 and shadcn-style components |
| Models and forms | Zod 4 |
| Database | SQLite through `bun:sqlite` |
| SQL and models | Drizzle ORM |
| Migrations | Drizzle Kit |
| API docs | OpenAPI and self-hosted Swagger UI |
| Tests | `bun:test` and Hono's in-process client |
| Production | Bun image, Compose, Caddy, GitHub Actions |

Every dependency is introduced when the step first needs it. Some pages add a
package before the first test so the failure is a missing API, not a missing
package; the test still comes before the implementation.

## What “finished” means

The app has tests that prove one user cannot touch another user's tasks, that a
reset link works once, that a form without a CSRF token is rejected, and that a
read-only token cannot write. The API and the web page have a cross-interface
test. The last part builds the image, deploys it, and restores a backup.

Next: [how this book works](/learn-ts-web/start/how-this-book-works/).
