#!/usr/bin/env bash
set -euo pipefail

dir="${1:-backups}"
image="${TODO_IMAGE:-localhost/todo-web:latest}"
volume="${TODO_VOLUME:-todo-web_todo-data}"
mkdir -p "$dir"
dir="$(realpath "$dir")"
name="todos-$(date -u +%Y%m%dT%H%M%SZ).db"

podman run --rm \
	--user root \
	--volume "$volume":/data \
	--volume "$dir":/backups:Z \
	"$image" \
	bun src/backup.ts "/backups/$name" >/dev/null

echo "$dir/$name"
