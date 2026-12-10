---
title: How this book works
description: The test loop, the Bun loop, and how to read code, output, and errors.
---

The book has two kinds of steps. The First TypeScript steps teach one language
idea with a small program and a test. The app steps add one behavior to the todo
app with a test. Most pages use the same loop.

We describe the behavior, write a test for it, and run the test. The test fails.
Then we write the smallest code that makes it pass, run the test again, clean up,
and save the working state.

That loop repeats until the app is done. A failing test is a clear next step,
which helps when the language and the web are both new.

## The loop in detail

1. **State the behavior.** One sentence, in plain words.
2. **Write the test.** The test says what the app should do, in code.
3. **Run it.** `bun test` runs the suite.
4. **Read the failure.** The output points at a file, a line, and a value.
5. **Make it pass.** Write the smallest change that turns the failure into a
   pass.
6. **Clean up.** Rename, move, or simplify now that the behavior is protected.
7. **Save the step.** Commit the working state in Git.

Most steps start with a failing test. A few setup, review, and release pages
have no new behavior to test; they run the existing suite instead. That is the
exception, not the rule.

## The Bun loop

Bun runs TypeScript directly. There is no separate build step for the server,
and `bun test` is built in. The app's toolchain is:

```console
$ bun install
$ bun test
$ bun run dev
```

`bun install` reads `package.json` and writes `bun.lock`. `bun test` finds the
tests. `bun run dev` starts the app and the Tailwind watcher together.

## Reading the code

TypeScript code uses braces and semicolons. The book shows complete files and
small excerpts. A block with a file name above it belongs to that file:

```ts title="src/domain/models.ts"
export function cleanTitle(raw: string): string {
  const title = raw.trim();
  if (!title) throw new Error('Task cannot be empty.');
  return title;
}
```

The title bar tells you where the code lives. Sometimes a block shows only part
of a file. The prose says what was left out, and an ellipsis (`...`) marks the
gap. We never hide lines without telling you.

Terminal blocks start each command with `$`:

```console
$ bun test
```

Type the part after `$`. The lines below it are output. Your paths, timings, and
commit hashes will differ from the book's. When that matters, the sentence after
the block says so.

## Reading errors

A TypeScript error names the file, the line, and the problem. Read the first
error first; later errors are often consequences of the first one. A test
failure shows the expected value and the received value. Start there, then work
back to the code that produced the value.

## What “finished” means

Every step ends with a working state and a saved commit. The reference app has
tests for services, web pages, the API, migrations, security, and the
cross-interface behavior. The book's checks also verify that quoted code still
matches the app, that new words are introduced in order, and that internal
links resolve.

Next: [the reference app](/learn-ts-web/start/the-reference-app/).
