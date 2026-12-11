export const APP_NAME = 'first-typescript';

export type Task = { title: string };

export function makeTask(title: string): Task {
  return { title };
}
