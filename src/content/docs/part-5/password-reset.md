---
title: Password reset
description: Send a single-use link, hash the token, and revoke old sessions.
---

A reader who forgets a password needs a recovery path that does not reveal which
emails are registered. The app creates a random reset token, stores its hash,
and sends the raw token in a link. The link works once and expires.

## New words

| Word | Meaning |
| --- | --- |
| reset token | a random value that proves control of an email |
| single use | the token cannot be used a second time |
| expiry | the time after which a token is invalid |
| enumeration | learning which accounts exist from different responses |
| mailer | the code that sends a message |

## The behavior

The request page always says “if that address is registered.” A missing account
and a present account produce the same page. When the account exists, the mailer
receives a link with the raw token; the database stores only a hash.

<!-- verify: src/services/auth.ts -->
```ts title="src/services/auth.ts"
  async requestReset(email: string): Promise<string | null> {
    const parsed = resetRequestSchema.safeParse({ email });
    if (!parsed.success) {
      throw new InvalidInput('Enter a valid email address.', validationErrors(parsed.error));
    }
    const user = findUserByEmail(this.database.db, parsed.data.email);
    if (!user) return null;
    const raw = randomToken('reset_');
    const createdAt = nowSeconds(this.now());
    insertReset(this.database.db, {
      userId: user.id,
      tokenHash: hashToken(raw),
      expiresAt: createdAt + this.settings.resetTtl,
      createdAt,
    });
    await this.mailer.send({
      to: user.email,
      subject: 'Reset your password',
      text: `Open this link to reset your password: ${this.settings.baseUrl}/reset-password/${raw}`,
    });
    return raw;
  }
```

The mailer in development prints the link. The test mailer stores it so the test
can extract the token without reading a mailbox.

## Consuming the link

The reset route validates the token, hashes the new password, updates the user,
marks the token used, deletes other reset rows, and revokes every session. A
second visit finds no active row.

<!-- verify: tests/auth.test.ts -->
```ts title="tests/auth.test.ts"
test('password reset changes the password and consumes the link', async () => {
  await signupAndLogin(context);
  const forgotToken = await context.client.csrf('/forgot-password');
  const forgot = await context.client.postForm('/forgot-password', {
    email: 'ada@example.com',
    csrf_token: forgotToken,
  });
  expect(forgot.status).toBe(200);
  const mail = context.mailer.lastFor('ada@example.com');
  expect(mail).toBeTruthy();
  const raw = mail?.text.match(/reset-password\/(\S+)/)?.[1];
  expect(raw).toBeTruthy();
```

The rest of the test opens the link, posts the new password, checks the redirect,
revisits the old link for a `400`, and proves the old password no longer works.

Run the auth suite:

```console
$ bun test tests/auth.test.ts
5 pass
0 fail
```

The reset path is now tested from request to reuse.

## Why revoke sessions?

A password reset is a recovery event. If someone had the old password, their
session should not survive the change. The reset transaction removes every
session for the user, so the new password is the only way back in.

## If something went wrong

**The link says invalid immediately**: the raw token was hashed twice, or the
stored row expired. Use the same hash function for store and lookup.

**A second reset succeeds**: the row was not marked used, or the query still
accepts a used row. Check `usedAt` and the active-reset condition.

## Save this step

```console
$ git add src/services/auth.ts src/web/routes.tsx
$ git commit -m "Add single-use password reset"
```

Next, every task route enforces the owner.

Next: [your tasks](/learn-ts-web/part-5/your-todos/).
