import { z } from 'zod';
import { InvalidInput } from './errors';

export type TaskFilter = 'all' | 'active' | 'done';

export function parseTaskFilter(value: string | undefined): TaskFilter {
  return value === 'active' || value === 'done' ? value : 'all';
}

export const taskInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Task cannot be empty.')
    .max(200, 'Keep the title under 200 characters.'),
  category: z.string().trim().max(50, 'Keep the category under 50 characters.').default(''),
});

export type TaskInput = z.input<typeof taskInputSchema>;

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Enter an email address.')
  .max(320, 'That email address is too long.')
  .email('Enter a valid email address.');

export const passwordSchema = z
  .string()
  .min(12, 'Use at least 12 characters.')
  .max(200, 'Keep the password under 200 characters.');

export const signupSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password.').max(200),
});

export const resetRequestSchema = z.object({
  email: emailSchema,
});

export const resetSchema = z.object({
  password: passwordSchema,
});

export const apiTokenInputSchema = z.object({
  name: z.string().trim().min(1, 'Name the token.').max(50, 'Keep the name under 50 characters.'),
  write: z.boolean().default(false),
});

export function validationErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (typeof field === 'string' && !errors[field]) {
      errors[field] = issue.message;
    }
  }
  return errors;
}

export function parseTaskInput(input: TaskInput) {
  const result = taskInputSchema.safeParse(input);
  if (!result.success) {
    throw new InvalidInput('Check the task fields.', validationErrors(result.error));
  }
  return result.data;
}
