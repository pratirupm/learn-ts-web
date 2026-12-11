---
title: Passwords and signup
description: Hash passwords with Argon2id and reject duplicate accounts.
---

A password is never stored. The app stores a slow hash from Argon2id and compares
a later attempt with the same algorithm. The hash includes a salt, so two users
with the same password get different values. Signup validates the email and the
password before it hashes anything.

## New words

| Word | Meaning |
| --- | --- |
| hash | a one-way fingerprint of a value |
| salt | random data mixed into a hash |
| Argon2id | a memory-hard password hash |
| enum | a value chosen from a fixed list |
| conflict | a request that would duplicate existing data |

## The behavior

Signup takes an email and a password, normalizes the email, rejects a duplicate,
hashes the password, and stores the user. A duplicate email is a `409`; a bad
email or short password is a `422`.

<!-- verify: src/services/auth.ts -->
```ts title="src/services/auth.ts"
  async signup(email: string, password: string): Promise<User> {
    const parsed = signupSchema.safeParse({ email, password });
    if (!parsed.success) {
      throw new InvalidInput('Check the account fields.', validationErrors(parsed.error));
    }
    const normalized = parsed.data.email;
    if (findUserByEmail(this.database.db, normalized)) {
      throw new Conflict('An account with that email already exists.');
    }
    const passwordHash = await Bun.password.hash(parsed.data.password, {
      algorithm: 'argon2id',
      memoryCost: this.settings.argon2MemoryCost,
      timeCost: this.settings.argon2TimeCost,
    });
    try {
      return insertUser(this.database.db, {
        email: normalized,
        passwordHash,
        createdAt: nowSeconds(this.now()),
      });
    } catch {
      throw new Conflict('An account with that email already exists.');
    }
  }
```

The test settings lower the memory and time cost so the suite stays quick. The
development and production defaults are higher. `Bun.password.hash` creates the
salt and stores it in the returned string; no separate salt column is needed.

## Test signup

```console
$ bun test tests/auth.test.ts
5 pass
0 fail
```

The tests cover a new account, a duplicate email, a bad password, login, logout,
and a password reset. The duplicate check happens before the hash, but the
insert is also wrapped: two requests can race, and the unique index is the final
guard.

## Why not compare strings?

A fast hash is the wrong tool for a password. An attacker with a copy of the
database can try billions of guesses per second against SHA-256. Argon2id uses
memory and time, which makes each guess expensive. The cost is a few hundred
milliseconds on purpose.

Never log the password, the hash, or the reset token. The request log records the
path and status, not the form body.

## If something went wrong

**`Bun.password.hash` is slow in tests**: lower `ARGON2_MEMORY_COST` and
`ARGON2_TIME_COST` in the test settings, not in production.

**A duplicate creates two rows**: the unique index is missing, or the insert is
outside a transaction. Check the schema and the migration history.

## Save this step

```console
$ git add src/services/auth.ts tests/auth.test.ts
$ git commit -m "Hash passwords and create accounts"
```

Next, a hashed session token keeps the browser signed in.

Next: [sessions and login](/learn-ts-web/part-5/sessions-and-login/).
