---
title: HTML from TypeScript
description: Hono JSX components, props, children, escaping, and a document.
---

Hono JSX looks like React, but it renders on the server and sends a string. There
is no client bundle and no hydration. A component is a function that returns
markup; a prop is a value passed to that function. The browser receives HTML and
runs the small enhancement script if it is available.

## New words

| Word | Meaning |
|---|---|
| component | a function that returns markup |
| prop | a value passed into a component |
| children | the markup nested inside a component |
| escaping | turning `<` into `&lt;` so text cannot become markup |
| document | the full `html` element sent to the browser |

## The behavior

The app has a layout with a header, a main area, and a footer. An error page is a
component inside that layout. The same layout is used for every page.

A component receives typed props:

<!-- verify: src/web/components/error.tsx -->
```tsx title="src/web/components/error.tsx"
import type { FC } from 'hono/jsx';
import { Alert, AlertDescription, AlertTitle } from '../../../components/ui/alert';
import { buttonVariants } from '../../../components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle
} from '../../../components/ui/card';

type ErrorPageProps = {
  status: number;
  message: string;
  requestId: string;
};

export const ErrorPage: FC<ErrorPageProps> = ({ status, message, requestId }) => (
  <Card class="mx-auto max-w-xl">
    <CardHeader>
      <CardTitle>{status}</CardTitle>
    </CardHeader>
    <CardContent class="flex flex-col gap-4">
      <Alert variant="destructive">
        <AlertTitle>Something went wrong</AlertTitle>
        <AlertDescription>{message}</AlertDescription>
      </Alert>
      <p class="text-sm text-muted-foreground">
        Request <code class="font-mono text-xs">{requestId}</code>
      </p>
    </CardContent>
    <CardFooter>
      <a href="/tasks" class={buttonVariants({ variant: 'outline', size: 'sm' })}>
        Back to tasks
      </a>
    </CardFooter>
  </Card>
);
```

The `class` attribute is Hono JSX, not React's `className`. The `{message}` and
`{requestId}` values are text nodes; Hono escapes them. A user who names a task
`<script>` sees the text, not executable markup.

## The layout

`Layout` wraps the page. It reads the current user and CSRF token from the
request context, renders the navigation, and gives the page a title. The
renderer adds the doctype when it sends the document.

The route returns a component with `c.render`:

```tsx
return c.render(<ErrorPage status={404} message="That page does not exist." />, {
  title: '404',
});
```

`c.render` is typed by the `ContextRenderer` declaration in `layout.tsx`. The
title reaches the `<title>` element; the children reach `<main>`.

## Test the HTML

The test does not need a browser. It reads the response text and looks for the
pieces a reader can see:

```console
$ bun test tests/smoke.test.ts
2 pass
0 fail
```

The login page test checks the doctype, the heading, the stylesheet link, and the
CSP header. The same pattern will check each page as it arrives.

## Why not a template file?

A separate template language adds another syntax and another place to forget
escaping. Hono JSX keeps the markup in TypeScript, so the editor can check props
and the compiler can catch a missing value. The components are plain functions;
there is no client runtime.

## If something went wrong

**The page shows `[object Object]`**: a component was inserted where a string or
child was expected. Call the component with JSX, or return a string.

**A `<script>` tag appears in a task title**: the value went through
`dangerouslySetInnerHTML` or a raw helper. Use a text child; Hono escapes it.

## Save this step

```console
$ git add src/web/components/layout.tsx src/web/components/error.tsx
$ git commit -m "Render pages with Hono JSX"
```

Next, Tailwind and the component tokens give the pages one visual language.

Next: [a server-rendered design system](/learn-ts-web/part-3/a-server-rendered-design-system/).
