---
title: Hono JSX components
description: Props, children, escaping, layouts, and the no-hydration rule.
---

Hono JSX is a small server-side JSX runtime. A component is a function that
returns an element tree; Hono turns the tree into a string. There is no client
runtime and no hydration.

## A component

```tsx
type BadgeProps = {
  children: string;
  tone?: 'default' | 'muted';
};

function Badge({ children, tone = 'default' }: BadgeProps) {
  return <span class={tone === 'muted' ? 'text-muted-foreground' : ''}>{children}</span>;
}
```

Use `class`, not `className`. The `children` prop is the content between the
opening and closing tags. An optional prop has a default.

## A page

```tsx
app.get('/tasks', (c) =>
  c.render(
    <Layout title="Your tasks">
      <TasksPage tasks={tasks} csrfToken={c.get('csrfToken')} />
    </Layout>,
    { title: 'Your tasks' },
  ),
);
```

`c.render` uses the renderer from `jsxRenderer`. The layout adds the document,
navigation, and footer.

## Escaping

A text child is escaped. `<p>{title}</p>` renders a task title as text even when
it contains `<script>`. Do not use `dangerouslySetInnerHTML` for user data.

A URL attribute is not validated. If a URL comes from user input, check its
scheme before passing it to `href` or `src`.

## Lists

```tsx
<ul>
  {tasks.map((task) => (
    <li key={task.id}>{task.title}</li>
  ))}
</ul>
```

The app renders a list on the server. A form inside the list posts to a route and
redirects. No client state is needed for the core flow.

## Layouts

`jsxRenderer` adds the doctype and calls the layout with `children`. A page that
needs a different shell can render its own document; the app keeps one shell so
the navigation and theme stay consistent.
