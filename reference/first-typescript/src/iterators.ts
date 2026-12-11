export type Task = { title: string; done: boolean };

export function* taskTitles(tasks: Task[]): Generator<string> {
  for (const task of tasks) yield task.title;
}

export function take<T>(items: Iterable<T>, count: number): T[] {
  const result: T[] = [];
  for (const item of items) {
    if (result.length >= count) break;
    result.push(item);
  }
  return result;
}
