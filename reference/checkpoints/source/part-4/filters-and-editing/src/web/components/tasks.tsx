import type { FC } from 'hono/jsx';
import { Alert, AlertDescription, AlertTitle } from '../../../components/ui/alert';
import { Badge } from '../../../components/ui/badge';
import { Button, buttonVariants } from '../../../components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../../../components/ui/card';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import type { TaskCounts } from '../../db/queries/tasks';
import type { Task } from '../../db/schema';
import type { TaskFilter } from '../../domain/models';

function dateLabel(seconds: number): string {
  return new Date(seconds * 1000).toLocaleDateString('en', {
    month: 'short',
    day: 'numeric',
  });
}

const filters: Array<{ value: TaskFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'done', label: 'Done' },
];

const TaskRow: FC<{ task: Task; csrfToken: string }> = ({ task, csrfToken }) => (
  <li class="flex flex-col gap-3 border-b border-border py-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
    <div class="flex min-w-0 items-start gap-3">
      <form method="post" action={`/tasks/${task.id}/toggle`} class="pt-0.5">
        <input type="hidden" name="csrf_token" value={csrfToken} />
        <Button
          type="submit"
          variant="outline"
          size="sm"
          aria-label={task.done ? 'Mark active' : 'Mark done'}
        >
          {task.done ? 'Undo' : 'Done'}
        </Button>
      </form>
      <div class="min-w-0">
        <p
          class={task.done ? 'truncate text-muted-foreground line-through' : 'truncate font-medium'}
        >
          {task.title}
        </p>
        <div class="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {task.category ? <Badge variant="secondary">{task.category}</Badge> : null}
          <span>{dateLabel(task.createdAt)}</span>
          <span>{task.done ? 'Done' : 'Active'}</span>
        </div>
      </div>
    </div>
    <div class="flex items-center gap-1">
      <a href={`/tasks/${task.id}/edit`} class={buttonVariants({ variant: 'ghost', size: 'sm' })}>
        Edit
      </a>
      <a href={`/tasks/${task.id}/delete`} class={buttonVariants({ variant: 'ghost', size: 'sm' })}>
        Delete
      </a>
    </div>
  </li>
);

type TasksPageProps = {
  tasks: Task[];
  filter: TaskFilter;
  counts: TaskCounts;
  csrfToken: string;
  error?: string;
  draftTitle?: string;
  draftCategory?: string;
};

export const TasksPage: FC<TasksPageProps> = ({
  tasks,
  filter,
  counts,
  csrfToken,
  error,
  draftTitle = '',
  draftCategory = '',
}) => (
  <div class="flex flex-col gap-6">
    <Card>
      <CardHeader>
        <CardTitle>Your tasks</CardTitle>
        <CardDescription>
          {counts.all} total · {counts.active} active · {counts.done} done
        </CardDescription>
      </CardHeader>
      <CardContent class="flex flex-col gap-5">
        {error ? (
          <Alert variant="destructive">
            <AlertTitle>Check the task</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        <form method="post" action="/tasks" class="flex flex-col gap-3 sm:flex-row sm:items-end">
          <input type="hidden" name="csrf_token" value={csrfToken} />
          <div class="flex min-w-0 flex-1 flex-col gap-2">
            <Label for="title">Task</Label>
            <Input
              id="title"
              name="title"
              value={draftTitle}
              placeholder="What needs doing?"
              maxlength={200}
              required
            />
          </div>
          <div class="flex flex-col gap-2 sm:w-48">
            <Label for="category">Category</Label>
            <Input
              id="category"
              name="category"
              value={draftCategory}
              placeholder="errand"
              maxlength={50}
            />
          </div>
          <Button type="submit">Add task</Button>
        </form>
        <div class="flex flex-wrap gap-2">
          {filters.map((item) => (
            <a
              href={item.value === 'all' ? '/tasks' : `/tasks?filter=${item.value}`}
              class={buttonVariants({
                variant: item.value === filter ? 'secondary' : 'ghost',
                size: 'sm',
              })}
            >
              {item.label}
            </a>
          ))}
        </div>
      </CardContent>
    </Card>
    <Card>
      <CardContent class="pt-6">
        {tasks.length ? (
          <ul class="flex flex-col">
            {tasks.map((task) => (
              <TaskRow task={task} csrfToken={csrfToken} />
            ))}
          </ul>
        ) : (
          <p class="py-8 text-center text-sm text-muted-foreground">
            No tasks here yet. Add one above.
          </p>
        )}
      </CardContent>
    </Card>
  </div>
);

type TaskFormProps = {
  action: string;
  title: string;
  heading: string;
  description: string;
  csrfToken: string;
  error?: string;
  draftTitle?: string;
  draftCategory?: string;
  submitLabel: string;
};

const TaskFormPage: FC<TaskFormProps> = ({
  action,
  title,
  heading,
  description,
  csrfToken,
  error,
  draftTitle = '',
  draftCategory = '',
  submitLabel,
}) => (
  <Card class="mx-auto max-w-xl">
    <CardHeader>
      <CardTitle>{heading}</CardTitle>
      <CardDescription>{description}</CardDescription>
    </CardHeader>
    <CardContent class="flex flex-col gap-4">
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Check the task</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <form method="post" action={action} class="flex flex-col gap-4">
        <input type="hidden" name="csrf_token" value={csrfToken} />
        <div class="flex flex-col gap-2">
          <Label for="title">Task</Label>
          <Input id="title" name="title" value={draftTitle} maxlength={200} required />
        </div>
        <div class="flex flex-col gap-2">
          <Label for="category">Category</Label>
          <Input id="category" name="category" value={draftCategory} maxlength={50} />
        </div>
        <div class="flex flex-wrap gap-2">
          <Button type="submit">{submitLabel}</Button>
          <a href="/tasks" class={buttonVariants({ variant: 'ghost', size: 'sm' })}>
            Cancel
          </a>
        </div>
      </form>
    </CardContent>
    <CardFooter class="text-xs text-muted-foreground">{title}</CardFooter>
  </Card>
);

type EditTaskPageProps = {
  task: Task;
  csrfToken: string;
  error?: string;
  draftTitle?: string;
  draftCategory?: string;
};

export const EditTaskPage: FC<EditTaskPageProps> = ({
  task,
  csrfToken,
  error,
  draftTitle = task.title,
  draftCategory = task.category,
}) => (
  <TaskFormPage
    action={`/tasks/${task.id}`}
    title={`Task ${task.id}`}
    heading="Edit task"
    description="Change the title or category, then save."
    csrfToken={csrfToken}
    error={error}
    draftTitle={draftTitle}
    draftCategory={draftCategory}
    submitLabel="Save task"
  />
);

type DeleteTaskPageProps = {
  task: Task;
  csrfToken: string;
};

export const DeleteTaskPage: FC<DeleteTaskPageProps> = ({ task, csrfToken }) => (
  <Card class="mx-auto max-w-xl">
    <CardHeader>
      <CardTitle>Delete task</CardTitle>
      <CardDescription>This removes the task for good.</CardDescription>
    </CardHeader>
    <CardContent class="flex flex-col gap-4">
      <p class="rounded-lg border border-border bg-muted/40 p-3 text-sm">{task.title}</p>
      <form method="post" action={`/tasks/${task.id}/delete`} class="flex flex-wrap gap-2">
        <input type="hidden" name="csrf_token" value={csrfToken} />
        <Button type="submit" variant="destructive">
          Delete task
        </Button>
        <a href="/tasks" class={buttonVariants({ variant: 'ghost', size: 'sm' })}>
          Cancel
        </a>
      </form>
    </CardContent>
  </Card>
);
