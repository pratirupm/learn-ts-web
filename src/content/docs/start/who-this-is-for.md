---
title: Who this is for
description: The assumptions this book makes about you, and what it does not assume.
---

This book is for people who can already program in some language. You know what
a variable is, how a loop works, and how to run a command in a terminal. You may
have used arrays, objects, functions, and classes in another language. You do
not need to know TypeScript, JavaScript, Git, HTTP, HTML, SQL, or how a web
server works.

If you have never programmed at all, this book moves too quickly. Learn one
language first, then come back. The examples assume you are comfortable reading
small pieces of code and trying them.

## What you do not need

- No TypeScript or JavaScript experience.
- No web experience.
- No database experience.
- No client framework.
- No paid services or cloud accounts.

You need a computer where you can install tools, a terminal, a browser, and a
text editor. That is the whole list.

## How the book talks

We build together; you type and decide. When a word is new, it gets a short
definition where it first appears. When a command produces output, the output
is real and was run on the versions recorded in the verification notes.

Some ideas map to things you already know. A TypeScript interface describes the
shape of an object. A Bun module is a file that exports values. A server is a
program that waits for a request and writes a response. Comparisons are
allowed; a specific previous language is never assumed.

## What “finished” means

You will build one app and grow it. It starts with one user and no accounts. It
gains signup, login, sessions, password reset, ownership, CSRF, API keys, rate
limits, a JSON API, and a production deployment. Each step ends with a working
state and a saved commit.

The app is smaller than a production product, but it is not a toy. It has
hashing, hashed sessions, single-use reset links, scoped tokens, tests, and a
deployment. The point is to show the whole path from one file to a server that
keeps running.

Next: [what you will build](/learn-ts-web/start/what-you-will-build/).
