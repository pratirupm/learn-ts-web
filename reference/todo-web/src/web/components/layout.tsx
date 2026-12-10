import type { Child, FC, PropsWithChildren } from 'hono/jsx';
import { useRequestContext } from 'hono/jsx-renderer';
import { Button, buttonVariants } from '../../../components/ui/button';
import type { AppEnv } from '../../context';

declare module 'hono' {
  interface ContextRenderer {
    (content: Child, props: { title: string }): Response;
  }
}

type LayoutProps = PropsWithChildren<{ title: string }>;

export const Layout: FC<LayoutProps> = ({ title, children }) => {
  const c = useRequestContext<AppEnv>();
  const user = c.get('user');
  const csrfToken = c.get('csrfToken');
  const requestId = c.get('requestId');

  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#ffffff" />
        <meta name="description" content="A small, tested todo app." />
        <title>{title} · Todo</title>
        <link rel="icon" href="/static/favicon.svg" type="image/svg+xml" />
        <link rel="stylesheet" href="/static/app.css" />
        <script src="/static/theme-boot.js"></script>
      </head>
      <body class="min-h-screen bg-background text-foreground antialiased">
        <header class="border-b border-border">
          <div class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <a href="/tasks" class="font-heading text-sm font-semibold tracking-tight">
              Todo
            </a>
            <nav class="flex flex-wrap items-center gap-1">
              {user ? (
                <>
                  <a href="/tasks" class={buttonVariants({ variant: 'ghost', size: 'sm' })}>
                    Tasks
                  </a>
                  <a href="/tokens" class={buttonVariants({ variant: 'ghost', size: 'sm' })}>
                    API tokens
                  </a>
                  <span class="px-2 text-xs text-muted-foreground">{user.email}</span>
                  <form method="post" action="/logout" class="inline-flex">
                    <input type="hidden" name="csrf_token" value={csrfToken} />
                    <Button type="submit" variant="ghost" size="sm">
                      Log out
                    </Button>
                  </form>
                </>
              ) : (
                <>
                  <a href="/login" class={buttonVariants({ variant: 'ghost', size: 'sm' })}>
                    Log in
                  </a>
                  <a href="/signup" class={buttonVariants({ variant: 'default', size: 'sm' })}>
                    Sign up
                  </a>
                </>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                data-theme-toggle
                aria-pressed="false"
              >
                Dark
              </Button>
            </nav>
          </div>
        </header>
        <main class="mx-auto w-full max-w-5xl px-4 py-8 sm:py-12">{children}</main>
        <footer class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 pb-8 text-xs text-muted-foreground">
          <span>Bun + TypeScript Web with Tests</span>
          <span class="flex items-center gap-2">
            Request <span id="request-id">{requestId}</span>
            <button
              type="button"
              class="underline underline-offset-2 hover:text-foreground"
              data-copy="request-id"
              data-copy-status="copy-status"
              hidden
            >
              Copy
            </button>
            <span id="copy-status" role="status" aria-live="polite" />
          </span>
        </footer>
        <script src="/static/app.js" defer></script>
      </body>
    </html>
  );
};
