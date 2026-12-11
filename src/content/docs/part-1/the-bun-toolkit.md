---
title: The Bun toolkit
description: Files, globs, hashing, and the built-ins that replace small packages.
---

Bun ships a file API, a glob walker, cryptographic hashes, SQLite, a test
runner, and a server. You do not need a package for those jobs. This page uses
the file and hash tools and leaves a file on disk for the test to read.

## New words

| Word | Meaning |
|---|---|
| `Bun.file` | a lazy handle to a file |
| `Bun.write` | write bytes or text to a path |
| `Bun.Glob` | match paths with `*` and `**` |
| SHA-256 | a fixed-length fingerprint of bytes |
| glob | a pattern that matches file names |

## The behavior

`writeAndRead` writes text and reads it back. `matches` lists files in a folder.
`hashText` returns a SHA-256 hex digest. The test uses a temporary folder so the
working tree stays clean.

Write the test:

<!-- verify: repo:reference/first-typescript/tests/toolkit.test.ts -->
```ts title="tests/toolkit.test.ts"
import { expect, test } from 'bun:test';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { hashText, matches, writeAndRead } from '../src/toolkit';

test('Bun.file reads what Bun.write wrote', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'first-ts-'));
  try {
    const path = join(dir, 'note.txt');
    expect(await writeAndRead(path, 'hello')).toBe('hello');
    await writeFile(join(dir, 'other.txt'), 'other');
    expect(matches('*.txt', dir)).toEqual(['note.txt', 'other.txt']);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('Bun.CryptoHasher hashes text', async () => {
  expect(await hashText('hello')).toBe(
    '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824',
  );
});
```

Add the functions:

<!-- verify: repo:reference/first-typescript/src/toolkit.ts -->
```ts title="src/toolkit.ts"
export async function hashText(text: string): Promise<string> {
  return new Bun.CryptoHasher('sha256').update(text).digest('hex');
}

export async function writeAndRead(path: string, text: string): Promise<string> {
  await Bun.write(path, text);
  return Bun.file(path).text();
}

export function matches(pattern: string, cwd: string): string[] {
  return [...new Bun.Glob(pattern).scanSync({ cwd })].sort();
}
```

`Bun.write` handles strings and bytes. `Bun.file(path).text()` reads the content
as text. `scanSync` returns an iterable, so the spread collects it before sorting.

Run the tests:

```console
$ bun test tests/toolkit.test.ts
2 pass
0 fail
```

The hash is the same 64-character value every time, which makes it useful for
detecting changes. It is not encryption; anyone can compute it. A password hash
needs a salt and a slow algorithm, which is why the app uses `Bun.password` for
passwords and a plain SHA-256 for opaque tokens.

## Why a temporary folder?

A test that writes into the project would leave files behind and could collide
with another test. `mkdtemp` creates a private folder and `rm` removes it. The
app uses a similar pattern for its SQLite test database.

## If something went wrong

**`ENOENT: no such file or directory`**: the parent folder does not exist.
`Bun.write` creates a file, not a missing directory tree.

**A different hash**: the input has a newline, or the encoding is different.
Hash exactly the bytes you meant to hash.

## Save this step

```console
$ git add src/toolkit.ts tests/toolkit.test.ts
$ git commit -m "Use Bun files, globs, and hashing"
```

Next, workers, processes, and queues move work off the request path.

Next: [workers, processes, and queues](/learn-ts-web/part-1/workers-processes-queues/).
