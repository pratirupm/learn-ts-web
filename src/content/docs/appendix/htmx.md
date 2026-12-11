---
title: HTMX
description: Add partial updates without turning the app into a client framework.
---

HTMX sends an HTML request from an attribute and swaps the response into the
page. It is a progressive enhancement: the form still works as a normal POST
without JavaScript. The app does not need it, but it is a useful next step for a
list that updates often.

## A fragment route

```ts
app.get('/tasks/fragment', (c) => {
  const user = requireUser(c);
  return c.html(<TaskList tasks={tasks.list(user.id)} csrfToken={c.get('csrfToken')} />);
});
```

The route returns the same server-rendered component, not JSON. The page can
swap it into a container.

## The attribute

```html
<form method="post" action="/tasks"
      hx-post="/tasks" hx-target="#task-list" hx-swap="outerHTML">
  ...
</form>
```

With JavaScript, the form posts and the response replaces the list. Without
JavaScript, the form posts and the browser follows the redirect. The server
needs to answer both shapes: a full page for the normal POST and a fragment for
the HTMX request.

## CSRF

A fragment request still needs the token. The hidden field travels with the
form; the response can include a fresh token. Do not put the token in a URL.

## When not to use it

Do not use HTMX to hide a missing server rule. The route still validates, checks
the owner, and returns the right status. The fragment is a render target, not a
security boundary.

The book's app uses full pages because a todo list changes less often than a
chat. HTMX is a good fit when a small region changes and a full page load would
lose scroll or focus.
