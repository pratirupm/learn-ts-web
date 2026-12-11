---
title: Where next
description: Projects that use the same loop with a larger surface.
---

The todo app is a complete path, not the end. The next project can reuse the
shape: one service layer, a server-rendered interface, a JSON API, tests, and a
deploy.

## Add a feature

- A task due date and a calendar filter.
- A shared list with an invitation.
- A bulk import from a CSV file.
- A weekly digest in a background job.
- A passkey or OAuth login.

Each one adds a boundary: a new table, a new form, a new query, or a new worker.
Write the failing test at the boundary first.

## Change the database

Try PostgreSQL with Drizzle. Keep the service and the tests; change the driver,
the schema helpers, and the migration dialect. Measure the write path before and
after.

## Change the interface

Add an HTMX fragment for a list that updates without a page reload. Keep the
normal form as the no-JavaScript fallback. Do not turn the whole app into a
client framework for one widget.

## Read more code

- The Hono documentation for routing, JSX, and middleware.
- The Drizzle documentation for schema, queries, and migrations.
- The Bun documentation for `Bun.serve`, `bun:sqlite`, `Bun.password`, and
  `Bun.file`.
- The OWASP cheat sheets for sessions, CSRF, and password storage.

## Keep the loop

The useful habit is not a framework. It is the loop: state the behavior, write a
test, read the failure, make the smallest change, and save the working state.
That loop moves to any language, framework, and database.
