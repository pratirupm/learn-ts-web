import { and, count, desc, eq, sql } from 'drizzle-orm';
import type { AppDb } from '../index';
import { type Task, tasks } from '../schema';

export type TaskCounts = { all: number; active: number; done: number };

export function insertTask(
  db: AppDb,
  input: { userId: number; title: string; category: string; createdAt: number },
): Task {
  return db.insert(tasks).values(input).returning().get() as Task;
}

export function listTasks(
  db: AppDb,
  userId: number,
  filter: 'all' | 'active' | 'done' = 'all',
): Task[] {
  const where =
    filter === 'all'
      ? eq(tasks.userId, userId)
      : and(eq(tasks.userId, userId), eq(tasks.done, filter === 'done'));
  return db
    .select()
    .from(tasks)
    .where(where)
    .orderBy(desc(tasks.createdAt), desc(tasks.id))
    .all() as Task[];
}

export function getTask(db: AppDb, userId: number, taskId: number): Task | null {
  return (
    (db
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, taskId), eq(tasks.userId, userId)))
      .get() as Task | undefined) ?? null
  );
}

export function updateTask(
  db: AppDb,
  userId: number,
  taskId: number,
  input: { title: string; category: string },
): Task | null {
  return (
    (db
      .update(tasks)
      .set(input)
      .where(and(eq(tasks.id, taskId), eq(tasks.userId, userId)))
      .returning()
      .get() as Task | undefined) ?? null
  );
}

export function toggleTask(db: AppDb, userId: number, taskId: number): Task | null {
  return (
    (db
      .update(tasks)
      .set({ done: sql`1 - ${tasks.done}` })
      .where(and(eq(tasks.id, taskId), eq(tasks.userId, userId)))
      .returning()
      .get() as Task | undefined) ?? null
  );
}

export function deleteTask(db: AppDb, userId: number, taskId: number): Task | null {
  return (
    (db
      .delete(tasks)
      .where(and(eq(tasks.id, taskId), eq(tasks.userId, userId)))
      .returning()
      .get() as Task | undefined) ?? null
  );
}

export function taskCounts(db: AppDb, userId: number): TaskCounts {
  const rows = db
    .select({ done: tasks.done, total: count() })
    .from(tasks)
    .where(eq(tasks.userId, userId))
    .groupBy(tasks.done)
    .all();
  const counts: TaskCounts = { all: 0, active: 0, done: 0 };
  for (const row of rows) {
    const total = Number(row.total);
    counts.all += total;
    if (row.done) counts.done += total;
    else counts.active += total;
  }
  return counts;
}
