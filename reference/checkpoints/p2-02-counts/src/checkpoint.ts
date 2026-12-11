export function cleanTitle(raw: string): string {
  const title = raw.trim();
  if (!title) throw new Error('Task cannot be empty.');
  return title;
}

export function summarize(tasks: Array<{ done: boolean }>): { all: number; active: number; done: number } {
  const done = tasks.filter((task) => task.done).length;
  return { all: tasks.length, active: tasks.length - done, done };
}
