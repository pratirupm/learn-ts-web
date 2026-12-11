---
title: HTTP status codes
description: The codes the app uses, and the reason for each one.
---

A status code is the first sentence of a response. The app uses a small set on
purpose. A client can decide what to do before it reads the body.

| Code | Meaning in this app |
|---|---|
| `200` | a page or JSON value |
| `201` | an API resource was created |
| `204` | an API delete succeeded with no body |
| `303` | a form succeeded; follow the `Location` |
| `400` | a reset link is invalid or expired |
| `401` | no session or a bad bearer token |
| `403` | a valid token lacks a scope, or a form token is bad |
| `404` | a page, task, or route is missing or foreign |
| `409` | an email already exists |
| `422` | a form or JSON body fails a rule |
| `429` | too many attempts in the window |
| `500` | an unexpected server error |

## Why `303` after a form

A browser refresh repeats the last request. A `303` turns the POST into a GET of
the redirect target. The task is not created twice.

## Why `401` and `403`

`401` says the request has no valid identity. `403` says the identity is known
but not allowed. The API uses both; the web form uses `403` for a missing CSRF
token because the page is the identity context.

## Why `404` for a foreign row

A `403` would confirm that the row exists. A `404` gives the same answer as a
missing row and avoids leaking ids. The service raises `NotFound`; the adapter
maps it.

## Why `422`

`400` is a malformed request. `422` is well-formed input that fails a rule, such
as an empty title. The form can show the field error and keep the draft.

## The envelope

The API error body is stable:

```json
{ "error": { "code": "invalid_input", "message": "Task cannot be empty." } }
```

The status is for the client's control flow; the code is for its program; the
message is for the person.
