#!/usr/bin/env bash
set -euo pipefail

app="reference/todo-web"
image="localhost/todo-web:check"
volume="todo-backup-check-data"
dir="$(mktemp -d)"

cleanup() {
	podman volume rm -f "$volume" >/dev/null 2>&1 || true
	rm -rf "$dir"
}
trap cleanup EXIT

podman build --format docker -f "$app/deploy/Containerfile" -t "$image" "$app" >/dev/null
podman volume create "$volume" >/dev/null

podman run --rm \
	--volume "$volume":/data \
	--env APP_ENV=development \
	--env SECRET_KEY=backup-check-secret-at-least-32-bytes \
	--env BASE_URL=http://127.0.0.1:18082 \
	--env SECURE_COOKIES=false \
	"$image" bun src/db/migrate.ts >/dev/null

podman run --rm \
	--volume "$volume":/data \
	"$image" \
	bun -e "import { Database } from 'bun:sqlite'; const db = new Database('/data/todos.db'); db.run(\"insert into users (email, password_hash, created_at) values ('backup@example.com', '!disabled', 0)\"); db.run(\"insert into tasks (user_id, title, category, done, created_at) values (1, 'backup me', '', 0, 0)\"); db.close();" >/dev/null

TODO_IMAGE="$image" TODO_VOLUME="$volume" bash "$app/deploy/backup.sh" "$dir" >/dev/null

backup="$(find "$dir" -name 'todos-*.db' | head -1)"
if [[ -z "$backup" ]]; then
	echo "no backup file" >&2
	exit 1
fi
bun -e "import { Database } from 'bun:sqlite'; const db = new Database('$backup', { readonly: true }); const row = db.query('select count(*) as count from tasks').get(); console.log('backup contains', row.count, 'task'); if (row.count !== 1) process.exit(1); db.close();"

# Add a second task, then restore the backup and prove it is gone.
podman run --rm \
	--volume "$volume":/data \
	"$image" \
	bun -e 'import { Database } from "bun:sqlite"; const db = new Database("/data/todos.db"); db.prepare("insert into tasks (user_id, title, category, done, created_at) values (?, ?, ?, ?, ?)").run(1, "after backup", "", 0, 0); db.close();' >/dev/null
TODO_IMAGE="$image" TODO_VOLUME="$volume" bash "$app/deploy/restore.sh" "$backup" >/dev/null

podman run --rm \
	--volume "$volume":/data \
	"$image" \
	bun -e "import { Database } from 'bun:sqlite'; const db = new Database('/data/todos.db', { readonly: true }); const row = db.query('select count(*) as count from tasks').get(); console.log('restored database contains', row.count, 'task'); if (row.count !== 1) process.exit(1); db.close();"
