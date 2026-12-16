import { z } from 'zod';

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

const safeHttpUrlSchema = z
  .string()
  .trim()
  .max(500, 'Avatar URL must be at most 500 characters')
  .refine(
    (val) => {
      if (val === '') return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Avatar URL must be a valid http or https URL' }
  );

export const uuidParamSchema = (paramName: string) =>
  z.object({
    [paramName]: z.string().uuid(`Invalid ${paramName} identifier`),
  });

export const projectMemberParamsSchema = z.object({
  id: z.string().uuid('Invalid project identifier'),
  userId: z.string().uuid('Invalid user identifier'),
});

export const projectInvitationParamsSchema = z.object({
  id: z.string().uuid('Invalid project identifier'),
  invitationId: z.string().uuid('Invalid invitation identifier'),
});

export const updateProfileSchema = z
  .object({
    full_name: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(100, 'Full name must be at most 100 characters')
      .optional(),
    avatar_url: z.union([safeHttpUrlSchema, z.null()]).optional(),
  })
  .strict();

export const createProjectSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Project name must be at least 2 characters')
      .max(120, 'Project name must be at most 120 characters'),
    description: z
      .string()
      .trim()
      .max(2000, 'Description must be at most 2000 characters')
      .default(''),
    subject: z
      .string()
      .trim()
      .min(1, 'Subject or course is required')
      .max(120, 'Subject must be at most 120 characters'),
    start_date: z.string().regex(isoDateRegex, 'Start date must be YYYY-MM-DD'),
    deadline: z.string().regex(isoDateRegex, 'Deadline must be YYYY-MM-DD'),
  })
  .refine((data) => data.deadline >= data.start_date, {
    message: 'Deadline must be on or after the start date',
    path: ['deadline'],
  });

export const updateProjectSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Project name must be at least 2 characters')
      .max(120, 'Project name must be at most 120 characters')
      .optional(),
    description: z.string().trim().max(2000).optional(),
    subject: z.string().trim().min(1).max(120).optional(),
    start_date: z.string().regex(isoDateRegex, 'Start date must be YYYY-MM-DD').optional(),
    deadline: z.string().regex(isoDateRegex, 'Deadline must be YYYY-MM-DD').optional(),
    status: z.enum(['active', 'archived']).optional(),
  })
  .strict();

export const createInvitationSchema = z
  .object({
    invited_role: z.enum(['member', 'mentor']),
    expires_in_days: z.number().int().min(1).max(30).default(7),
  })
  .strict();

export const joinProjectSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(4, 'Invitation code is required')
      .max(40, 'Invitation code is too long'),
  })
  .strict();

export const createTaskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Task title is required')
      .max(200, 'Task title must be at most 200 characters'),
    description: z.string().trim().max(2000).default(''),
    assigned_to: z.string().uuid('Invalid assignee identifier').nullable().optional(),
    priority: z.enum(['low', 'medium', 'high']).default('medium'),
    status: z.enum(['todo', 'in_progress', 'done']).default('todo'),
    due_date: z.union([z.string().regex(isoDateRegex, 'Due date must be YYYY-MM-DD'), z.null()]).optional(),
  })
  .strict();

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(2000).optional(),
    assigned_to: z.string().uuid('Invalid assignee identifier').nullable().optional(),
    priority: z.enum(['low', 'medium', 'high']).optional(),
    status: z.enum(['todo', 'in_progress', 'done']).optional(),
    position: z.number().int().min(0).max(10000).optional(),
    due_date: z.union([z.string().regex(isoDateRegex, 'Due date must be YYYY-MM-DD'), z.null()]).optional(),
  })
  .strict();

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});

export const createMessageSchema = z
  .object({
    content: z
      .string()
      .trim()
      .min(1, 'Message cannot be empty')
      .max(2000, 'Message must be at most 2000 characters'),
  })
  .strict();

export const createFeedbackSchema = z
  .object({
    content: z
      .string()
      .trim()
      .min(1, 'Feedback content cannot be empty')
      .max(4000, 'Feedback must be at most 4000 characters'),
  })
  .strict();

export const updateFeedbackSchema = z
  .object({
    content: z
      .string()
      .trim()
      .min(1, 'Feedback content cannot be empty')
      .max(4000, 'Feedback must be at most 4000 characters'),
  })
  .strict();
