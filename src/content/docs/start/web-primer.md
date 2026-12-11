---
title: HTTP, HTML, and SQL
description: The three ideas a web app needs before the first route.
---

A web app answers HTTP requests, returns HTML, and stores rows in a database.
This page is a short map of those three ideas. The book teaches them in more
detail as the app needs them.

## HTTP

A client sends a request with a method, a path, headers, and sometimes a body.
The server sends a response with a status code, headers, and a body.

| Method | Meaning |
|---|---|
| `GET` | Read something |
| `POST` | Send a form or create something |
| `PATCH` | Change part of something |
| `DELETE` | Remove something |

A status code says what happened. `200` is success, `303` sends the browser to
another page after a form, `404` means the thing is missing, `422` means the
input is invalid, and `500` means the server failed. `302` is a temporary
redirect; the book uses `303` after a successful form.

Headers carry metadata. `Content-Type` says what a body contains. `Set-Cookie`
asks the browser to store a cookie. `Authorization` carries an API token.

## HTML

HTML is a tree of elements. A form sends fields by `name`:

```html
<form method="post" action="/tasks">
  <label for="title">Task</label>
  <input id="title" name="title" required>
  <button type="submit">Add task</button>
</form>
```

The browser sends `title=Buy+milk` in the request body. The server validates it
and either redirects (`303`) or renders the form again with an error (`422`).

The app uses CSS for layout and a small script for enhancement. Every core flow
works without JavaScript. That constraint keeps the server in charge.

## SQL

SQLite stores tables, rows, and columns. A schema is the shape of those tables.
A query reads or changes rows:

```sql
select id, title, done from tasks where user_id = ? order by id desc;
insert into tasks (user_id, title, done, created_at) values (?, ?, 0, ?) returning *;
```

The `?` marks a bound value. Never build SQL by joining user text; a bound value
keeps the database from treating input as SQL.

A migration is a versioned schema change. The app starts with a task table and
grows a user table, sessions, reset tokens, and API tokens. Each migration can
be applied to an empty database, and the tests apply them to a fresh copy.

## The loop

A request arrives. A route reads the form or JSON, calls a service, and renders
HTML or JSON. The service validates the rule and calls a query. The query talks
to SQLite. The response goes back with a status and headers. Every chapter in
the app follows that path.

Next: [set up your workbench](/learn-ts-web/start/setup/).
