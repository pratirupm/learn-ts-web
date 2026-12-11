export class TaskError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TaskError';
  }
}

export function requireTitle(raw: string): string {
  const title = raw.trim();
  if (!title) throw new TaskError('Task cannot be empty.');
  return title;
}
