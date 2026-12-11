---
title: A server-rendered design system
description: Tailwind, shadcn-style components, and a CSS build that stays on the server.
---

A design system is a small set of decisions repeated everywhere: spacing,
colors, borders, type, focus rings, and states. The app uses Tailwind CSS 4 for
utility classes and a vendored shadcn-style component set for the repeated
pieces. There is no React and no Radix runtime.

## New words

| Word | Meaning |
|---|---|
| utility class | a small CSS class that sets one property |
| design token | a named color, radius, spacing, or font value |
| variant | a named style choice such as `outline` or `destructive` |
| vendored | copied into the project instead of imported at runtime |
| CSS build | the step that turns the source CSS into one static file |

## Add the tools

```console
$ bun add --dev tailwindcss @tailwindcss/cli
$ bun add class-variance-authority cn tw-animate-css
$ bunx shadcnui-hono-jsx init --preset b0
$ bunx shadcnui-hono-jsx add button card input label alert badge table separator checkbox
```

The preset writes the theme and the components into the project. The components
are source files, not a runtime package. The command needs network access for the
preset.

## The stylesheet

The source imports Tailwind, imports the preset theme, tells Tailwind where the
components live, and defines the self-hosted font.

<!-- verify: src/styles/app.css -->
```css title="src/styles/app.css"
@import "tailwindcss";
@import "../../styles/shadcn/theme.css";

@source "../../components/ui";
@source "../**/*.tsx";

@font-face {
  font-family: "Inter Variable";
  font-style: normal;
  font-weight: 100 900;
  font-display: swap;
  src: url("/static/fonts/inter-latin-var.woff2") format("woff2");
}
```

Tailwind scans the `.tsx` files and emits only the classes they use. The output
is one `src/static/app.css` file. The server serves it; the browser does not run
Tailwind.

## The components

`components/ui/button.tsx`, `card.tsx`, `input.tsx`, and the rest are copied
source. They use `class-variance-authority` for variants and a small `cn` helper
to merge class names. A button looks like this at the call site:

```tsx
<Button variant="outline" size="sm">Save task</Button>
```

The component owns the focus ring, disabled state, and dark-mode classes. The
page owns the label and the action.

The set is deliberately small: button, input, label, card, alert, badge, table,
separator, and checkbox. Pages use links and forms for the rest. A dialog is a
page, not a client-side modal.

## The build

```console
$ bun run css:build
≈ tailwindcss v4.3.5
Done in 100ms
```

The build writes a minified file under `src/static/`. The development script
runs the server and the watcher together with `bun run --parallel`. The
production image runs the same build in its builder stage.

## Why no React or Radix?

The app must work with JavaScript disabled. Radix primitives need client state
and hydration for their behavior. The shadcn port uses native elements:
`<dialog>`, `<details>`, `<select>`, and normal form controls. The look is
carried by Tailwind and the theme tokens; the behavior belongs to the browser.

That trade keeps the client small and the server in charge. The progressive
script still adds the theme switch, password reveal, and copy button, but a
reader without JavaScript can use every core form.

## If something went wrong

**A class has no effect**: the file that contains it is not under a `@source`
path, or the class was built dynamically and Tailwind cannot see the full string.
Use a complete class name.

**The page loads without styles**: the CSS build was not run, or `/static/app.css`
is missing. Run `bun run css:build` and check the network response.

## Save this step

```console
$ git add src/styles/app.css components/ui styles/shadcn
$ git commit -m "Add the Tailwind design system"
```

Next, the same JSX renders a complete page.

Next: [HTML from TypeScript](/learn-ts-web/part-3/html-from-typescript/).
