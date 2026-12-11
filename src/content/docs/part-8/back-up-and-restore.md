---
title: Back up and restore
description: Use SQLite's online backup, inspect the copy, and restore it offline.
---

A backup is only useful if it opens and contains the rows you expect. The app
uses SQLite's `VACUUM INTO` to write a consistent copy while the database is
open. The backup script runs a one-off container, and the restore script replaces
the volume after the app is stopped.

## New words

| Word | Meaning |
| --- | --- |
| online backup | a copy made while the database is open |
| consistent snapshot | a copy with one transaction's view of the data |
| restore | replace the live database with a backup |
| volume | the persistent storage the database lives on |
| inspection | opening the backup and checking its rows |

## The backup function

<!-- verify: src/backup.ts -->
```ts title="src/backup.ts"
import { Database } from 'bun:sqlite';
import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

export async function backupDatabase(source: string, target: string): Promise<void> {
  await mkdir(dirname(target), { recursive: true });
  const database = new Database(source);
  try {
    const escaped = target.replaceAll("'", "''");
    database.exec(`VACUUM INTO '${escaped}'`);
  } finally {
    database.close();
  }
}

if (import.meta.main) {
  const target = Bun.argv[2];
  if (!target) {
    console.error('usage: bun src/backup.ts <target.db>');
    process.exit(1);
  }
  const source = Bun.env.DATABASE_PATH ?? './todos.db';
  await backupDatabase(source, target);
  console.log(`backup written to ${target}`);
}
```

`VACUUM INTO` writes a new database file. The source keeps running. The backup
does not contain the `-wal` or `-shm` sidecars because it is a complete file.

## The scripts

`deploy/backup.sh` runs a one-off container with the data volume and a host
directory mounted, then prints the file path. The one-off container uses root
only to write the host directory. `deploy/restore.sh` runs as the app user,
removes the sidecars, and copies the backup into `/data/todos.db`.

## Check the round trip

```console
$ bun run app:backup-check
backup contains 1 task
restored database contains 1 task
```

The check creates a database, inserts a task, backs it up, adds a second task,
restores the backup, and verifies the second task is gone. The backup is opened
by a separate process, so a corrupt file fails the check.

## Schedule it

The systemd timer runs the backup service once a day. Keep more than one copy;
rotate by date or keep a week. A backup on the same disk as the database is not a
backup against disk failure.

## If something went wrong

**The backup file is empty**: the target directory was not writable. The backup
container prints the SQLite error; fix the mount or the user.

**Restore leaves the old data**: the app was running, or the `-wal` file was not
removed. Stop the app and remove the sidecars before the copy.

## Save this step

```console
$ git add src/backup.ts deploy/backup.sh deploy/restore.sh
$ git commit -m "Back up and restore the SQLite database"
```

Next, use more than one core without lying to yourself about the database.

Next: [use every core](/learn-ts-web/part-8/use-every-core/).
