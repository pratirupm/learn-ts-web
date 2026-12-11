---
title: TypeScript for programmers
description: A quick tour of JavaScript and TypeScript for someone who already programs.
---

TypeScript is JavaScript with a type checker. Every TypeScript file is also a
JavaScript file after the types are removed. The runtime stays JavaScript; the
types are a tool for the editor, the compiler, and the reader. Bun runs
TypeScript directly, so the server does not need a separate build step.

If you know another language, these are the parts that differ most.

## Values and names

`const` names a value that will not be reassigned. `let` names one that will.
`var` is old; the book does not use it. Types come after the name:

```ts
const title: string = 'Buy milk';
let count: number = 0;
const done: boolean = false;
```

TypeScript can infer the type from the value, so the annotation is optional
when the value is obvious. Use one when it makes the boundary clearer.

## Functions

```ts
function formatPrice(cents: number, symbol = '$'): string {
  return `${symbol}${(cents / 100).toFixed(2)}`;
}
```

The `${}` inside backticks inserts a value into a template string. The `: string`
after the parameter list is the return type. A parameter with `= '$'` has a
default.

## Objects and arrays

```ts
const task = { title: 'Buy milk', done: false };
const tasks = [task];
const titles = tasks.map((item) => item.title);
```

An object groups named values. An array is an ordered list. `map`, `filter`, and
`reduce` are the tools you will use most. TypeScript checks that `item` has a
`title` because the array was built from tasks that do.

## Types

A type describes a shape:

```ts
type Task = {
  id: number;
  title: string;
  done: boolean;
};
```

A union says “one of these”:

```ts
type Filter = 'all' | 'active' | 'done';
```

A `!` after a name is a non-null assertion. It tells the compiler to trust you.
Use it rarely; a runtime check is almost always better.

## Async

A `Promise` represents work that will finish later. `await` pauses the current
async function until the promise settles:

```ts
const response = await fetch('https://example.com');
const text = await response.text();
```

Bun provides `fetch`, timers, cryptography, SQLite, and the file APIs. You do
not need a package for those.

## Modules

A file is a module. `export` makes a value available; `import` brings one in:

```ts
export function greet(name: string): string {
  return `Hello, ${name}!`;
}
```

The book uses `bun test` for tests. A test imports the code, calls it, and
checks the result. That is the whole loop.

Next: [HTTP, HTML, and SQL](/learn-ts-web/start/web-primer/).
