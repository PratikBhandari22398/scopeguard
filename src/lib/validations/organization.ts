import { z } from 'zod';

export const ORGANIZATION_TYPES = [
  'agency',
  'product_studio',
  'consultancy',
  'internal_engineering',
  'other',
] as const;

export const COMPANY_SIZES = ['1-5', '6-20', '21-50', '51-200', '200+'] as const;

export const WORKSPACE_PURPOSES = [
  'client_scope_protection',
  'meeting_to_requirements',
  'change_control_audit',
  'all_in_one',
] as const;

export const createOrganizationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Organization name must be at least 2 characters.')
    .max(100, 'Organization name cannot exceed 100 characters.'),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, 'Slug must be at least 2 characters.')
    .max(60, 'Slug cannot exceed 60 characters.')
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'Slug may contain only lowercase letters, numbers, and hyphens.',
    ),
  organizationType: z.enum(ORGANIZATION_TYPES, {
    message: 'Select an organization type.',
  }),
  companySize: z.enum(COMPANY_SIZES, {
    message: 'Select a company size.',
  }),
  workspacePurpose: z.enum(WORKSPACE_PURPOSES, {
    message: 'Select a workspace purpose.',
  }),
});

export const switchOrganizationSchema = z.object({
  organizationId: z.string().uuid('organizationId must be a valid UUID.'),
});

export const invitableRoleSchema = z.enum(['admin', 'member']);

export const inviteMemberSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
  role: invitableRoleSchema,
});

export const updateMemberRoleSchema = z.object({
  role: invitableRoleSchema,
});

export type CreateOrganizationInput = z.infer<typeof createOrganizationSchema>;
export type SwitchOrganizationInput = z.infer<typeof switchOrganizationSchema>;
export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;
export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;
