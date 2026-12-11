---
title: From the outside
description: Use a real socket, a cookie jar, and curl to follow the redirects.
---

The test client calls the app in process. That is fast, but it skips the socket,
the browser cookie rules, and the actual `Bun.serve` process. This page uses
`curl` to follow the same flow from the outside.

## New words

| Word | Meaning |
|---|---|
| cookie jar | a file that stores cookies between curl requests |
| session cookie | a cookie that identifies a signed-in browser |
| redirect chain | the sequence of responses that ends on a page |
| `Set-Cookie` | the response header that asks the browser to store a cookie |
| real socket | a TCP connection to a running server |

## Start the server

```console
$ bun run db:migrate
$ bun run dev
```

The app answers on `http://127.0.0.1:3000`. Use a cookie jar so the CSRF cookie
and the session cookie survive between commands:

```console
$ curl -s -c /tmp/jar -b /tmp/jar http://127.0.0.1:3000/signup -o /tmp/signup.html
$ grep -o 'name="csrf_token" value="[^"]*"' /tmp/signup.html
```

The grep output includes the token. Paste that value into the form:

```console
$ curl -s -c /tmp/jar -b /tmp/jar -o /dev/null -w '%{http_code} %{redirect_url}\n' \
    -X POST http://127.0.0.1:3000/signup \
    --data-urlencode 'email=ada@example.com' \
    --data-urlencode 'password=correct horse battery staple' \
    --data-urlencode 'csrf_token=PASTE_TOKEN'
303 http://127.0.0.1:3000/login?notice=created
```

The `303` and the `Location` header are the contract. A browser follows the
redirect; curl does not unless you ask.

## Sign in and read

The login form has its own CSRF token. Use the same jar:

```console
$ curl -s -c /tmp/jar -b /tmp/jar http://127.0.0.1:3000/login -o /tmp/login.html
$ grep -o 'name="csrf_token" value="[^"]*"' /tmp/login.html
$ curl -s -c /tmp/jar -b /tmp/jar -o /dev/null -w '%{http_code} %{redirect_url}\n' \
    -X POST http://127.0.0.1:3000/login \
    --data-urlencode 'email=ada@example.com' \
    --data-urlencode 'password=correct horse battery staple' \
    --data-urlencode 'csrf_token=PASTE_TOKEN' \
    --data-urlencode 'next=/tasks'
303 http://127.0.0.1:3000/tasks
$ curl -s -b /tmp/jar http://127.0.0.1:3000/tasks | grep -o 'Your tasks'
Your tasks
```

The cookie jar now contains `session` and `csrf`. The server reads the session
token, hashes it, and finds the user; the CSRF cookie is still there for the next
form.

## Why this page matters

The in-process tests prove the handlers. The outside check proves the process,
the cookie flags, the redirects, and the static files. A bug in `Bun.serve` or a
cookie attribute shows up here, not in a direct `app.request` call.

The cluster check in the app repository does the same flow across two Bun
processes. It creates a task through one worker and reads it through another.

## If something went wrong

**`403` on the form**: the token came from a different page or the cookie jar was
not passed. Use the same jar for the GET and the POST.

**The session cookie is missing**: the login failed, or `Set-Cookie` was dropped
by a proxy. Check the login response headers.

## Save this step

No new app code. The working app is the state to save.

Next, accounts start with ownership.

Next: [a task belongs to a user](/learn-ts-web/part-5/accounts-and-the-schema/).
