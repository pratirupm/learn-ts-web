---
title: Publish and deploy on every tag
description: Build the image in CI, push it to GHCR, and deploy over SSH.
---

A tag is a promise that one version is known. The image workflow builds that
version, pushes it to the GitHub Container Registry, and the deploy workflow
runs the host script over SSH. The host pulls the exact tag; it never deploys a
moving `latest`.

## New words

| Word | Meaning |
| --- | --- |
| tag | a named point in Git, used here as a version |
| registry | a server that stores container images |
| GHCR | GitHub's container registry |
| secret | a value GitHub injects into a workflow but does not print |
| SSH action | a step that runs commands on a remote host |

## The image workflow

<!-- verify: deploy/github/app-image.yml -->
```yaml title="deploy/github/app-image.yml"
name: App image

on:
  push:
    tags: ["v*"]

permissions:
  contents: read
  packages: write

jobs:
  image:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: docker/setup-buildx-action@v3
      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - uses: docker/build-push-action@v6
        with:
          context: reference/todo-web
          file: reference/todo-web/deploy/Containerfile
          push: true
          tags: ghcr.io/${{ github.repository_owner }}/todo-web:${{ github.ref_name }}
```

The workflow runs only on `v*` tags. `packages: write` lets the token push the
image. The tag comes from `github.ref_name`, so `v1.0.0` produces
`ghcr.io/owner/todo-web:v1.0.0`.

## The deploy workflow

<!-- verify: deploy/github/app-deploy.yml -->
```yaml title="deploy/github/app-deploy.yml"
name: Deploy app

on:
  workflow_run:
    workflows: ["App image"]
    types: [completed]
  workflow_dispatch:

permissions:
  contents: read

jobs:
  deploy:
    if: github.event_name == 'workflow_dispatch' || github.event.workflow_run.conclusion == 'success'
    runs-on: ubuntu-latest
    steps:
      - uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.DEPLOY_HOST }}
          username: ${{ secrets.DEPLOY_USER }}
          key: ${{ secrets.DEPLOY_SSH_KEY }}
          script: |
            set -euo pipefail
            cd /srv/todo-web
            ./deploy.sh ghcr.io/${{ github.repository_owner }}/todo-web:${{ github.event.workflow_run.head_branch }}
```

The deploy job runs after a successful image run, or by hand. It uses three
repository secrets: the host, the user, and the private key. The host script
pulls the image, migrates, and checks health.

## Create the tag

```console
$ git tag -a v1.0.0 -m "First production image"
$ git push origin v1.0.0
```

The tag starts the image workflow. The deploy workflow starts after the image
workflow succeeds. A failed build leaves the host on its previous image.

## Why immutable tags?

A `latest` tag can point at a different image tomorrow. A version tag names one
build, which makes a rollback possible: run the deploy script with the previous
tag. Keep the old image in the registry until the next few deploys are healthy.

## If something went wrong

**The registry rejects the push**: the workflow lacks `packages: write`, or the
repository has not allowed the package. Check the workflow permissions.

**SSH fails**: the key, host, or user secret is wrong. Run the deploy script by
hand once to separate the host from the workflow.

## Save this step

```console
$ git add deploy/github/app-image.yml deploy/github/app-deploy.yml
$ git commit -m "Publish and deploy on version tags"
```

Next, keep a copy of the database you can restore.

Next: [back up and restore](/learn-ts-web/part-8/back-up-and-restore/).
