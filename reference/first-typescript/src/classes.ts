export type TaskData = {
  id: number;
  title: string;
  done: boolean;
};

export class Task {
  readonly id: number;
  title: string;
  done: boolean;

  constructor(data: TaskData) {
    this.id = data.id;
    this.title = data.title;
    this.done = data.done;
  }

  toggle(): this {
    this.done = !this.done;
    return this;
  }

  toJSON(): TaskData {
    return { id: this.id, title: this.title, done: this.done };
  }
}
