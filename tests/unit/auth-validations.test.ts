import { describe, expect, it } from 'vitest';
import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
  updateProfileSchema,
} from '@/lib/validations/auth';
import {
  createOrganizationSchema,
  inviteMemberSchema,
} from '@/lib/validations/organization';

describe('Auth and Organization Zod schemas', () => {
  it('validates signup payload and rejects mismatched passwords', () => {
    const ok = signupSchema.safeParse({
      fullName: 'Pratik Bhandari',
      email: 'pratik@example.com',
      password: 'Password123!',
      confirmPassword: 'Password123!',
    });
    expect(ok.success).toBe(true);

    const mismatch = signupSchema.safeParse({
      fullName: 'Pratik Bhandari',
      email: 'pratik@example.com',
      password: 'Password123!',
      confirmPassword: 'DifferentPassword!',
    });
    expect(mismatch.success).toBe(false);
  });

  it('validates login, forgot-password, reset-password, and profile schemas', () => {
    expect(
      loginSchema.safeParse({ email: 'user@example.com', password: 'secret' }).success,
    ).toBe(true);
    expect(forgotPasswordSchema.safeParse({ email: 'bad-email' }).success).toBe(false);
    expect(
      resetPasswordSchema.safeParse({
        password: 'short',
        confirmPassword: 'short',
      }).success,
    ).toBe(false);
    expect(
      updateProfileSchema.safeParse({
        fullName: 'Updated Name',
        avatarUrl: 'https://example.com/avatar.png',
      }).success,
    ).toBe(true);
  });

  it('validates organization onboarding and prevents inviting owner role', () => {
    const validOrg = createOrganizationSchema.safeParse({
      name: 'Northstar Studio',
      slug: 'northstar-studio',
      organizationType: 'agency',
      companySize: '6-20',
      workspacePurpose: 'client_scope_protection',
    });
    expect(validOrg.success).toBe(true);

    const ownerInviteAttempt = inviteMemberSchema.safeParse({
      email: 'teammate@example.com',
      role: 'owner',
    });
    expect(ownerInviteAttempt.success).toBe(false);
  });
});
