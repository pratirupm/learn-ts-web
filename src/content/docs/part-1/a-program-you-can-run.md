---
title: A program you can run
description: Create a Bun project, write a first test, and run it.
---

A program you can run is the first tool. It gives you a place to try an idea,
fail, and read the message. In this page we create a small TypeScript project,
write one failing test, and make it pass.

## New words

| Word | Meaning |
|---|---|
| project | a folder with a `package.json` and source files |
| package | a named piece of code that can be installed |
| dependency | a package another package needs |
| lockfile | a record of the exact versions installed |
| test | code that checks a behavior and reports pass or fail |

## Create the project

Start with Bun's project helper:

```console
$ bun init --yes first-typescript
$ cd first-typescript
```

`bun init` creates `package.json`, `tsconfig.json`, and a starting `index.ts`.
We do not need the starting file; the tests are the path. Add Bun's types and
TypeScript as development dependencies:

```console
$ bun add --dev @types/bun typescript
```

The lockfile records the exact versions. Commit it so another machine gets the
same tools.

## The behavior

The first behavior is small: `greet("Ada")` returns `"Hello, Ada!"`. Write the
test in `tests/hello.test.ts`:

<!-- verify: repo:reference/first-typescript/tests/hello.test.ts -->
```ts title="tests/hello.test.ts"
import { expect, test } from 'bun:test';
import { greet } from '../src/hello';

test('greets a person by name', () => {
  expect(greet('Ada')).toBe('Hello, Ada!');
});
```

The import fails because the file does not exist yet. Run the test:

```console
$ bun test tests/hello.test.ts
error: Cannot find module '../src/hello'
```

The message names the missing module. That is the next line of work.

## Make it pass

Create the smallest source file that answers the test:

<!-- verify: repo:reference/first-typescript/src/hello.ts -->
```ts title="src/hello.ts"
export function greet(name: string): string {
  return `Hello, ${name}!`;
}
```

`name: string` is a type annotation. `: string` after the parentheses is the
return type. The backtick string inserts `name` into the text.

Run the test again:

```console
$ bun test tests/hello.test.ts
1 pass
0 fail
```

All three checks pass; the next section looks at why the loop matters.

## What you learned

A test imports code, calls it, and compares the result with `expect`. Bun finds
`*.test.ts` files and runs them. The failure is useful because it points at the
missing module; the pass is useful because it protects the greeting.

The project also has a type checker. Run it after the test:

```console
$ bun run typecheck
```

The command is quiet when every type fits. A TypeScript error names the file and
the line, like the missing-module error named the import.

## Save this step

```console
$ git init
$ git add .
$ git commit -m "Add the first TypeScript test"
```

The next page adds values, types, and small functions.

Next: [values and functions](/learn-ts-web/part-1/values-and-functions/).
