---
title: Modules and packages
description: Exports, imports, package.json, and the lockfile that pins a project.
---

A module is one file with its own scope. `export` makes a value available to
other files; `import` brings it in. A package is a module or a group of modules
published with a `package.json`. Bun reads that file to install and run the
project.

## New words

| Word | Meaning |
|---|---|
| module | a file that exports values |
| export | make a value available to another module |
| import | bring a value from another module |
| `package.json` | project metadata, scripts, and dependencies |
| dependency | a package the project needs |
| lockfile | exact versions for a reproducible install |

## The behavior

A module exports a name, a type, and a function. Another file imports them. The
test proves the exports work and that the type describes the object.

Write the test:

<!-- verify: repo:reference/first-typescript/tests/modules.test.ts -->
```ts title="tests/modules.test.ts"
import { expect, test } from 'bun:test';
import { APP_NAME, makeTask } from '../src/modules';

test('a module exports a value and a function', () => {
  expect(APP_NAME).toBe('first-typescript');
  expect(makeTask('Buy milk')).toEqual({ title: 'Buy milk' });
});
```

Add the module:

<!-- verify: repo:reference/first-typescript/src/modules.ts -->
```ts title="src/modules.ts"
export const APP_NAME = 'first-typescript';

export type Task = { title: string };

export function makeTask(title: string): Task {
  return { title };
}
```

`export type` exports a type only; it disappears at runtime. `export const` and
`export function` create values that stay in the JavaScript output. The import
uses the relative path `../src/modules`; Bun resolves it from the test file.

Run the test:

```console
$ bun test tests/modules.test.ts
1 pass
0 fail
```

The test imports two values and uses the type implicitly when it compares the
object. TypeScript checks the object against `Task` at the call site.

## package.json and the lockfile

The project's `package.json` names the project, sets `"type": "module"`, and
lists scripts and dependencies. The `bun install` command reads it, installs
packages, and writes `bun.lock`. Commit the lockfile so another machine can
install the same versions.

The app later adds Hono, Zod, Drizzle, and Tailwind. Each dependency is a tool,
not decoration; the page that needs it explains why.

## If something went wrong

**`Cannot find module '../src/modules'`**: the path is wrong, the file has a
different name, or the file has no export with that name.

**`The requested module does not provide an export named 'makeTask'`**: the
function is declared but not exported. Add `export` before it.

## Save this step

```console
$ git add src/modules.ts tests/modules.test.ts
$ git commit -m "Organize code into a module"
```

Next, decorators and `using` add behavior and cleanup.

Next: [decorators and using](/learn-ts-web/part-1/decorators-and-using/).
