---
title: TypeScript syntax
description: The type syntax that appears most often in the app.
---

TypeScript adds types to JavaScript. The types disappear at runtime; Bun runs the
JavaScript that remains. This page is a quick map of the syntax the app uses.

## Primitives and arrays

```ts
const title: string = 'Buy milk';
const count: number = 3;
const done: boolean = false;
const tags: string[] = ['home', 'errand'];
```

A type comes after the name and a colon. `string[]` is an array of strings.

## Objects and type aliases

```ts
type Task = {
  id: number;
  title: string;
  done: boolean;
};

const task: Task = { id: 1, title: 'Buy milk', done: false };
```

A type alias names a shape. An object literal must have every required property
and no unknown property.

## Unions and literals

```ts
type Filter = 'all' | 'active' | 'done';
type MaybeTitle = string | null;
```

A union means one of the listed types. A literal union limits a string to the
exact values.

## Functions

```ts
function add(a: number, b: number): number {
  return a + b;
}

const double = (value: number): number => value * 2;
```

The return type follows the parameter list. Arrow functions use the same type
syntax.

## Generics

```ts
function first<T>(items: T[]): T | undefined {
  return items[0];
}
```

`T` is a type parameter. The caller's value decides it. The return type says the
array may be empty.

## Narrowing

```ts
function label(value: string | null): string {
  if (value === null) return 'missing';
  return value.toUpperCase();
}
```

After the `null` check, TypeScript knows `value` is a string. A `typeof` or
`instanceof` check narrows in the same way.

## Modules

```ts
export function greet(name: string): string {
  return `Hello, ${name}!`;
}

import { greet } from './hello';
```

A file is a module. `export` makes a value available; `import` brings it in.
Bun resolves the relative path.

## Async

```ts
async function load(url: string): Promise<string> {
  const response = await fetch(url);
  return response.text();
}
```

An async function returns a promise. `await` pauses that function, not the whole
process.
