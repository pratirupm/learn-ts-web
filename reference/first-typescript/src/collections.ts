export type Task = {
  title: string;
  done: boolean;
};

export function summarize(tasks: Task[]): { all: number; active: number; done: number } {
  const done = tasks.filter((task) => task.done).length;
  return { all: tasks.length, done, active: tasks.length - done };
}

export function titles(tasks: Task[]): string[] {
  return tasks.map((task) => task.title);
}
