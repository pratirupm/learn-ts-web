import { z } from '@hono/zod-openapi';

export const TaskOut = z
  .object({
    id: z.number().int().positive(),
    title: z.string(),
    category: z.string(),
    done: z.boolean(),
    created_at: z.number().int(),
  })
  .openapi('Task');

export const TaskCreateIn = z
  .object({
    title: z.string().trim().min(1).max(200),
    category: z.string().trim().max(50).default(''),
  })
  .openapi('TaskCreate');

export const TaskUpdateIn = z
  .object({
    title: z.string().trim().min(1).max(200),
    category: z.string().trim().max(50).default(''),
  })
  .openapi('TaskUpdate');

export const TaskIdParam = z.object({
  id: z.coerce.number().int().positive(),
});

export const ErrorOut = z
  .object({
    error: z.object({
      code: z.string(),
      message: z.string(),
    }),
  })
  .openapi('Error');
