import { z } from 'zod';

export const projectStatusSchema = z.enum(['active', 'paused', 'completed', 'archived']);

export const createProjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Project name must be at least 2 characters.')
    .max(120, 'Project name cannot exceed 120 characters.'),
  clientName: z
    .string()
    .trim()
    .min(2, 'Client name must be at least 2 characters.')
    .max(120, 'Client name cannot exceed 120 characters.'),
  description: z
    .string()
    .trim()
    .max(2000, 'Description cannot exceed 2000 characters.')
    .optional(),
  status: projectStatusSchema.default('active'),
});

export const updateProjectSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    clientName: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    status: projectStatusSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one updatable field is required.',
  });

export const projectIdParamSchema = z.object({
  projectId: z.string().uuid('projectId must be a valid UUID.'),
});

export type CreateProjectSchema = z.infer<typeof createProjectSchema>;
export type UpdateProjectSchema = z.infer<typeof updateProjectSchema>;
