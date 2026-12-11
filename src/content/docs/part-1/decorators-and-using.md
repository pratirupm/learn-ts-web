---
title: Decorators and using
description: Wrap a method with a decorator and release a resource with using.
---

A decorator changes a class or method without rewriting its body. `using` runs a
cleanup method when a block ends. Both are TypeScript features that fit the app:
a decorator can add logging, and `using` can close a database statement or a
temporary file.

## New words

| Word | Meaning |
|---|---|
| decorator | a function that changes a class or method |
| class method decorator | a decorator placed on a method |
| `using` | declare a resource that is disposed at block end |
| `Symbol.dispose` | the method `using` calls for cleanup |
| resource | a value that must be closed or released |

## The behavior

A `Counter` has an `increment` method with a method decorator. The decorator
returns a wrapper that calls the original method. A `TempValue` releases its
value when a `using` block ends.

Write the test:

<!-- verify: repo:reference/first-typescript/tests/decorators.test.ts -->
```ts title="tests/decorators.test.ts"
import { expect, test } from 'bun:test';
import { Counter, TempValue } from '../src/decorators';

test('a standard method decorator preserves the method', () => {
  const counter = new Counter();
  expect(counter.increment()).toBe(1);
  expect(counter.increment()).toBe(2);
});

test('using disposes a resource at the end of the block', () => {
  let resource: TempValue;
  {
    using value = new TempValue();
    resource = value;
    expect(value.value).toBe('open');
  }
  expect(resource.value).toBeNull();
});
```

Add the decorator and the resource:

<!-- verify: repo:reference/first-typescript/src/decorators.ts -->
```ts title="src/decorators.ts"
function tagged<This, Args extends unknown[], Return>(
  target: (this: This, ...args: Args) => Return,
  context: ClassMethodDecoratorContext<This, (this: This, ...args: Args) => Return>,
): (this: This, ...args: Args) => Return {
  if (context.kind !== 'method') return target;
  return function (this: This, ...args: Args): Return {
    return target.call(this, ...args);
  };
}

export class Counter {
  #count = 0;

  @tagged
  increment(): number {
    this.#count += 1;
    return this.#count;
  }
}

export class TempValue {
  value: string | null = 'open';

  [Symbol.dispose](): void {
    this.value = null;
  }
}
```

The decorator receives the original method and a context object. The wrapper
uses `target.call(this, ...args)` so the method still sees the correct instance.
`[Symbol.dispose]` is the cleanup hook `using` looks for.

Run the tests:

```console
$ bun test tests/decorators.test.ts
2 pass
0 fail
```

Both tests pass. The second test checks the cleanup after the block, not inside
it.

## When to use a decorator

Use a decorator when the same wrapper should apply to many methods and the
wrapper does not hide the method's contract. Logging, timing, and retry are
common examples. Do not use a decorator to change a return type or to hide a
database call; the reader will have a harder time following the code.

The app uses plain functions and middleware for most cross-cutting work because
they are easier to see at the call site. The decorator page is here so the
syntax is familiar when a library uses it.

## If something went wrong

**`Decorators are not valid here`**: the decorator is on a parameter or a
function that is not a class member. Standard decorators apply to classes,
methods, accessors, and fields.

**`value.value` is still `'open'`**: the `using` block did not end, or the class
has no `[Symbol.dispose]` method. A normal `const` does not call cleanup.

## Save this step

```console
$ git add src/decorators.ts tests/decorators.test.ts
$ git commit -m "Add a method decorator and a disposable resource"
```

Next, the Bun toolkit puts files, hashing, and globs in reach.

Next: [the Bun toolkit](/learn-ts-web/part-1/the-bun-toolkit/).
