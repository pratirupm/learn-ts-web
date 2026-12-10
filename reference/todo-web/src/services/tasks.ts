import type { AppDatabase } from '../db';
import {
  deleteTask,
  getTask,
  insertTask,
  listTasks,
  taskCounts,
  toggleTask,
  updateTask,
} from '../db/queries/tasks';
import type { Task } from '../db/schema';
import { InvalidInput, NotFound } from '../domain/errors';
import { parseTaskInput, type TaskInput } from '../domain/models';
import { nowSeconds } from '../security/tokens';

export class TaskService {
  constructor(
    private readonly database: AppDatabase,
    private readonly now: () => number = () => Date.now(),
  ) {}

  create(userId: number, input: TaskInput): Task {
    const parsed = parseTaskInput(input);
    return insertTask(this.database.db, {
      userId,
      title: parsed.title,
      category: parsed.category,
      createdAt: nowSeconds(this.now()),
    });
  }

  list(userId: number, filter: 'all' | 'active' | 'done' = 'all'): Task[] {
    return listTasks(this.database.db, userId, filter);
  }

  counts(userId: number) {
    return taskCounts(this.database.db, userId);
  }

  get(userId: number, taskId: number): Task {
    const task = getTask(this.database.db, userId, taskId);
    if (!task) throw new NotFound('That task does not exist.');
    return task;
  }

  update(userId: number, taskId: number, input: TaskInput): Task {
    const parsed = parseTaskInput(input);
    const task = updateTask(this.database.db, userId, taskId, parsed);
    if (!task) throw new NotFound('That task does not exist.');
    return task;
  }

  toggle(userId: number, taskId: number): Task {
    const task = toggleTask(this.database.db, userId, taskId);
    if (!task) throw new NotFound('That task does not exist.');
    return task;
  }

  remove(userId: number, taskId: number): void {
    const task = deleteTask(this.database.db, userId, taskId);
    if (!task) throw new NotFound('That task does not exist.');
  }

  static invalid(message: string): never {
    throw new InvalidInput(message);
  }
}
