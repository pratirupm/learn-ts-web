#!/usr/bin/env bash
set -euo pipefail

backup="${1:?pass a backup file}"
image="${TODO_IMAGE:-localhost/todo-web:latest}"
volume="${TODO_VOLUME:-todo-web_todo-data}"
backup="$(realpath "$backup")"
name="$(basename "$backup")"

if ! { podman volume exists "$volume" >/dev/null 2>&1 || podman volume inspect "$volume" >/dev/null 2>&1; }; then
	echo "volume $volume does not exist" >&2
	exit 1
fi

podman run --rm \
	--volume "$volume":/data \
	--volume "$backup":/backup:ro,Z \
	"$image" \
	bun -e "import { copyFileSync, rmSync } from 'node:fs'; rmSync('/data/todos.db-wal', { force: true }); rmSync('/data/todos.db-shm', { force: true }); copyFileSync('/backup', '/data/todos.db');" >/dev/null

echo "restored $name into $volume"
