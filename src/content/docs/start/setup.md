---
title: Set up your workbench
description: Install Bun, check the tools, and make a folder for the project.
---

You need Bun, Git, curl, a browser, and an editor. Bun runs TypeScript, installs
packages, runs tests, and serves the app. You do not need Node.js, a separate
package manager, or a build tool for the server.

## Install Bun

Use the installer:

```console
$ curl -fsSL https://bun.com/install | bash
```

Close the terminal and open a new one so the `bun` command is on your path. On
Windows, use the PowerShell installer from the Bun documentation, then work
inside WSL 2. The commands in this book assume a Unix shell; WSL gives you one
without changing the rest of the instructions.

## Check the tools

```console
$ bun --version
1.4.5
$ git --version
git version 2.56.1
$ curl --version
curl 8.18.0
```

The exact versions can differ. You need a working command for each. If `bun` is
missing, the installer did not update your shell path; open a new terminal and
try again.

## Make a folder

Create one folder for the book's work. The name is yours; the book uses
`bun-web`.

```console
$ mkdir bun-web
$ cd bun-web
```

Inside it, the first step creates a project named `first-typescript`. Later,
Part 2 creates `todo-web` next to it. The book refers to those project folders
for the rest of the way.

## Git

Check that Git knows who you are:

```console
$ git config --global user.name
```

If that prints nothing, set a name and an email:

```console
$ git config --global user.name "Your Name"
$ git config --global user.email "you@example.com"
```

These appear in commits. Use whatever name and address you want; they do not
need to match a hosting account.

## An editor

Use any editor with TypeScript support. VS Code, Zed, or Neovim with a language
server all work. The book shows file names and code, not editor buttons.

## A browser

Any current browser will do. You will open `http://127.0.0.1:3000` and click
around. Keep the developer tools nearby; the Network tab shows the redirects the
book talks about. The app works with JavaScript disabled.

## The first command

In the next page you create a project and run a test:

```console
$ bun init --yes first-typescript
$ cd first-typescript
$ bun test
```

`bun init` creates the folder, a `package.json`, and a `tsconfig.json`.
`bun test` finds the test files. The next page writes the first one.

Next: [a program you can run](/learn-ts-web/part-1/a-program-you-can-run/).
