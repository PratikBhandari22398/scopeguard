'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { UserProfileSummary } from '@/lib/auth/session';
import { formatDateShort } from '@/lib/utils/format';
import { updateProfileSchema, type UpdateProfileInput } from '@/lib/validations/auth';

export function ProfileSettingsForm({ profile }: { profile: UserProfileSummary }) {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [saved, setSaved] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    mode: 'onBlur',
    defaultValues: {
      fullName: profile.fullName ?? '',
      avatarUrl: profile.avatarUrl ?? '',
    },
  });

  const onSubmit = async (values: UpdateProfileInput) => {
    setServerError(null);
    setSaved(false);

    try {
      const response = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setServerError(payload?.error?.message ?? 'Unable to update profile.');
        return;
      }

      setSaved(true);
      router.refresh();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to update profile.');
    }
  };

  return (
    <Card className="max-w-2xl">
      <CardHeader className="border-b border-beige">
        <CardTitle>Personal Profile</CardTitle>
        <CardDescription>
          Manage your ScopeGuard display name and optional avatar URL. Member since{' '}
          {formatDateShort(profile.createdAt)}.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-5">
        {serverError ? (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-terracotta/50 bg-terracotta/15 px-3.5 py-2.5 text-xs text-charcoal"
          >
            {serverError}
          </div>
        ) : null}

        {saved ? (
          <div
            role="status"
            className="mb-4 flex items-center gap-2 rounded-lg border border-olive/35 bg-sage/50 px-3.5 py-2.5 text-xs text-charcoal"
          >
            <CheckCircle2 className="h-4 w-4 text-olive" aria-hidden="true" />
            Profile saved successfully.
          </div>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="profile-email">Email address</Label>
            <Input id="profile-email" value={profile.email} disabled readOnly />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-name">Full name</Label>
            <Input
              id="profile-name"
              aria-invalid={Boolean(errors.fullName)}
              {...register('fullName')}
            />
            {errors.fullName ? (
              <p role="alert" className="text-xs text-terracotta">
                {errors.fullName.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-avatar">Avatar URL (optional)</Label>
            <Input
              id="profile-avatar"
              type="url"
              placeholder="https://..."
              aria-invalid={Boolean(errors.avatarUrl)}
              {...register('avatarUrl')}
            />
            {errors.avatarUrl ? (
              <p role="alert" className="text-xs text-terracotta">
                {errors.avatarUrl.message}
              </p>
            ) : null}
          </div>

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Saving changes...
              </>
            ) : (
              'Save Profile'
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
