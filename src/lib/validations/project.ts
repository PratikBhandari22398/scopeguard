import { z } from 'zod';

export const uuidSchema = z.string().uuid('Invalid UUID.');

export const projectStatusSchema = z.enum([
  'draft',
  'planning',
  'active',
  'on_hold',
  'paused',
  'completed',
  'archived',
]);

export const projectPrioritySchema = z.enum(['low', 'medium', 'high', 'critical']);

export const projectMemberRoleSchema = z.enum(['lead', 'editor', 'viewer']);

export const projectTypeSchema = z.enum([
  'software_delivery',
  'web_platform',
  'mobile_app',
  'saas_mvp',
  'enterprise_integration',
  'design_system',
  'consulting',
  'other',
]);

export const projectCurrencySchema = z.enum(['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD']);

const optionalDateStringSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format.')
  .nullable()
  .optional()
  .or(z.literal('').transform(() => null));

const optionalEmailSchema = z
  .string()
  .trim()
  .email('Enter a valid client contact email.')
  .nullable()
  .optional()
  .or(z.literal('').transform(() => null));

const optionalBudgetSchema = z.preprocess(
  (value) => {
    if (value === '' || value === undefined || value === null) return null;
    if (typeof value === 'string') return Number(value);
    return value;
  },
  z
    .number({ message: 'Estimated budget must be a valid number.' })
    .min(0, 'Budget cannot be negative.')
    .max(100_000_000, 'Estimated budget is unrealistically large.')
    .nullable()
    .optional(),
);

export const createProjectSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Project name must be at least 2 characters.')
      .max(120, 'Project name cannot exceed 120 characters.'),
    description: z
      .string()
      .trim()
      .max(2000, 'Description cannot exceed 2000 characters.')
      .nullable()
      .optional(),
    clientName: z
      .string()
      .trim()
      .min(2, 'Client name must be at least 2 characters.')
      .max(120, 'Client name cannot exceed 120 characters.'),
    clientContactEmail: optionalEmailSchema,
    projectType: projectTypeSchema.default('software_delivery'),
    status: projectStatusSchema.default('planning'),
    startDate: optionalDateStringSchema,
    expectedDeadline: optionalDateStringSchema,
    estimatedBudget: optionalBudgetSchema,
    currency: projectCurrencySchema.default('USD'),
    priority: projectPrioritySchema.default('medium'),
    ownerUserId: z.string().uuid().nullable().optional(),
    assignedMemberIds: z.array(z.string().uuid()).max(50).default([]),
    goals: z.string().trim().max(3000).nullable().optional(),
    notes: z.string().trim().max(3000).nullable().optional(),
    progressPercent: z.number().int().min(0).max(100).default(0),
  })
  .refine(
    (data) => {
      if (!data.startDate || !data.expectedDeadline) return true;
      return data.expectedDeadline >= data.startDate;
    },
    {
      path: ['expectedDeadline'],
      message: 'Expected deadline cannot be earlier than the start date.',
    },
  );

export const updateProjectSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    clientName: z.string().trim().min(2).max(120).optional(),
    clientContactEmail: optionalEmailSchema,
    projectType: projectTypeSchema.optional(),
    status: projectStatusSchema.optional(),
    startDate: optionalDateStringSchema,
    expectedDeadline: optionalDateStringSchema,
    estimatedBudget: optionalBudgetSchema,
    currency: projectCurrencySchema.optional(),
    priority: projectPrioritySchema.optional(),
    ownerUserId: z.string().uuid().nullable().optional(),
    goals: z.string().trim().max(3000).nullable().optional(),
    notes: z.string().trim().max(3000).nullable().optional(),
    progressPercent: z.coerce.number().int().min(0).max(100).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one updatable field is required.',
  })
  .refine(
    (data) => {
      if (!data.startDate || !data.expectedDeadline) return true;
      return data.expectedDeadline >= data.startDate;
    },
    {
      path: ['expectedDeadline'],
      message: 'Expected deadline cannot be earlier than the start date.',
    },
  );

export const projectIdParamSchema = z.object({
  projectId: z.string().uuid('projectId must be a valid UUID.'),
});

export const projectListQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z
    .enum([
      'all',
      'draft',
      'planning',
      'active',
      'on_hold',
      'paused',
      'completed',
      'archived',
    ])
    .default('all'),
  sortBy: z.enum(['updated_at', 'created_at', 'expected_deadline']).default('updated_at'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(9),
  includeArchived: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((v) => v === true || v === 'true')
    .default(false),
});

export const assignProjectMemberSchema = z.object({
  userId: z.string().uuid('userId must be a valid UUID.'),
  role: projectMemberRoleSchema.default('editor'),
});

export const removeProjectMemberSchema = z.object({
  userId: z.string().uuid('userId must be a valid UUID.'),
});

export type CreateProjectSchema = z.infer<typeof createProjectSchema>;
export type UpdateProjectSchema = z.infer<typeof updateProjectSchema>;
export type ProjectListQuerySchema = z.infer<typeof projectListQuerySchema>;
export type AssignProjectMemberSchema = z.infer<typeof assignProjectMemberSchema>;
