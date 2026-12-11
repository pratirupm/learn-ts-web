---
title: Values and functions
description: Types, template strings, defaults, and the small functions the app builds on.
---

A function is a name for a small piece of work. Good functions have one job, a
clear name, and a test that says what they guarantee. In this page we write a
price formatter and learn how TypeScript represents text, numbers, and missing
values.

## New words

| Word | Meaning |
|---|---|
| type annotation | a type written after a name, such as `count: number` |
| inference | TypeScript guessing a type from the value |
| template string | a backtick string that inserts values inside `${}` |
| default parameter | a value used when the caller omits an argument |
| return type | the type a function hands back |

## The behavior

`formatPrice` takes an integer number of cents and returns a price with a dollar
sign and two decimal places. It also takes a currency symbol with a default.

Write the test first:

<!-- verify: repo:reference/first-typescript/tests/values.test.ts -->
```ts title="tests/values.test.ts"
import { expect, test } from 'bun:test';
import { cleanTitle, formatPrice } from '../src/values';

test('formats cents with two decimals', () => {
  expect(formatPrice(1234)).toBe('$12.34');
});

test('changes the currency symbol', () => {
  expect(formatPrice(500, 'EUR ')).toBe('EUR 5.00');
});

test('trims a title and rejects an empty one', () => {
  expect(cleanTitle('  Buy milk  ')).toBe('Buy milk');
  expect(() => cleanTitle('   ')).toThrow('Task cannot be empty.');
});
```

Run it and watch the import fail. Then add the functions:

<!-- verify: repo:reference/first-typescript/src/values.ts -->
```ts title="src/values.ts"
export function formatPrice(cents: number, symbol = '$'): string {
  return `${symbol}${(cents / 100).toFixed(2)}`;
}

export function cleanTitle(raw: string): string {
  const title = raw.trim();
  if (!title) throw new Error('Task cannot be empty.');
  return title;
}
```

`(cents / 100).toFixed(2)` produces a string with two decimal places.
`symbol = '$'` is a default parameter; a caller can pass another symbol or leave
it out.

Run the tests:

```console
$ bun test tests/values.test.ts
3 pass
0 fail
```

All three checks pass; the formatter and the title rule now have a test.

## Why not use a float for money?

A binary floating-point number cannot represent every decimal fraction exactly.
For a todo app this does not matter. For a ledger it does. If cents must stay
exact, store integer cents as we do here and format only at the edge.

TypeScript has `number` for both integers and decimals; there is no separate
`int` type at runtime. The annotation documents the intent, and the test checks
the result.

## Small functions, clear names

`cleanTitle` has no database and no server. A test calls it with a string and
reads the result. When the form arrives later, the same function is the rule.

A function should be clear to call from a test. If it needs a database, a
request, or a running server, it is harder to test. The app pushes those
dependencies to the edge and keeps the rules small.

## If something went wrong

**`Expected: "$12.34", Received: "$12.3"`**: the format string is missing a
digit. Check the `toFixed(2)` call.

**`TypeError: Cannot read properties of undefined`**: the symbol was passed as
`undefined` instead of omitted. Pass a string, or leave the argument out.

## Save this step

```console
$ git add src/values.ts tests/values.test.ts
$ git commit -m "Format prices and clean titles"
```

Next, collections group values so we can summarize a list.

Next: [collections](/learn-ts-web/part-1/collections/).
