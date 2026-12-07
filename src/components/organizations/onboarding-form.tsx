'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Badge } from '@/components/ui/badge';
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
import { Select } from '@/components/ui/select';
import {
  createOrganizationSchema,
  type CreateOrganizationInput,
} from '@/lib/validations/organization';

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function OnboardingForm({ userEmail }: { userEmail: string }) {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [suggestedSlug, setSuggestedSlug] = React.useState<string | null>(null);
  const [slugEditedManually, setSlugEditedManually] = React.useState(false);
  const [isRedirecting, setIsRedirecting] = React.useState(false);
  const submitLockRef = React.useRef(false);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<CreateOrganizationInput>({
    resolver: zodResolver(createOrganizationSchema),
    mode: 'onBlur',
    defaultValues: {
      name: '',
      slug: '',
      organizationType: 'agency',
      companySize: '1-5',
      workspacePurpose: 'all_in_one',
    },
  });

  const isBusy = isSubmitting || isRedirecting;

  const submitWorkspace = async (values: CreateOrganizationInput): Promise<boolean> => {
    setServerError(null);
    setSuggestedSlug(null);

    try {
      const response = await fetch('/api/organizations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message =
          payload?.error?.message ?? 'Unable to create organization workspace.';

        if (payload?.error?.code === 'SLUG_TAKEN' || payload?.error?.field === 'slug') {
          setError('slug', { type: 'server', message });
          if (typeof payload?.error?.suggestedSlug === 'string') {
            setSuggestedSlug(payload.error.suggestedSlug);
          }
        }

        setServerError(message);
        return false;
      }

      setIsRedirecting(true);
      router.replace('/dashboard');
      return true;
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'Unable to create organization workspace.',
      );
      return false;
    }
  };

  const handleFormSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitLockRef.current || isBusy) return;
    submitLockRef.current = true;

    let succeeded = false;
    await handleSubmit(async (values) => {
      succeeded = await submitWorkspace(values);
    })(event);

    if (!succeeded) {
      submitLockRef.current = false;
    }
  };

  const applySuggestedSlug = () => {
    if (!suggestedSlug) return;
    setSlugEditedManually(true);
    setValue('slug', suggestedSlug, { shouldValidate: true, shouldDirty: true });
    clearErrors('slug');
    setServerError(null);
    setSuggestedSlug(null);
  };

  return (
    <Card className="w-full max-w-xl">
      <CardHeader className="border-b border-beige">
        <Badge tone="olive" className="w-fit">
          Organization Onboarding
        </Badge>
        <CardTitle className="mt-2 flex items-center gap-2 text-xl">
          <Building2 className="h-5 w-5 text-olive" aria-hidden="true" />
          Set up your ScopeGuard organization
        </CardTitle>
        <CardDescription>
          Signed in as <span className="font-medium text-charcoal">{userEmail}</span>. You
          will become the Owner of this workspace.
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

        <form onSubmit={handleFormSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="org-name">Organization name</Label>
            <Input
              id="org-name"
              placeholder="e.g., Northstar Delivery Studio"
              aria-invalid={Boolean(errors.name)}
              {...register('name', {
                onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
                  if (!slugEditedManually) {
                    setValue('slug', toSlug(event.target.value), {
                      shouldValidate: false,
                    });
                  }
                },
              })}
            />
            {errors.name ? (
              <p role="alert" className="text-xs text-terracotta">
                {errors.name.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="org-slug">Workspace URL slug</Label>
            <Input
              id="org-slug"
              placeholder="northstar-delivery-studio"
              aria-invalid={Boolean(errors.slug)}
              {...register('slug', {
                onChange: () => {
                  setSlugEditedManually(true);
                  if (suggestedSlug) setSuggestedSlug(null);
                },
                onBlur: (event: React.FocusEvent<HTMLInputElement>) => {
                  const normalized = toSlug(event.target.value);
                  if (normalized && normalized !== event.target.value) {
                    setValue('slug', normalized, { shouldValidate: true });
                  }
                },
              })}
            />
            {errors.slug ? (
              <p role="alert" className="text-xs text-terracotta">
                {errors.slug.message}
              </p>
            ) : null}
            {suggestedSlug ? (
              <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs text-charcoal/80">
                <span>Available suggestion:</span>
                <button
                  type="button"
                  onClick={applySuggestedSlug}
                  className="rounded border border-olive/40 bg-olive/10 px-2 py-0.5 font-mono text-xs font-medium text-charcoal transition hover:bg-olive/20"
                >
                  Use {suggestedSlug}
                </button>
              </div>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="org-type">Organization type</Label>
              <Select
                id="org-type"
                aria-invalid={Boolean(errors.organizationType)}
                {...register('organizationType')}
              >
                <option value="agency">Digital / Software Agency</option>
                <option value="product_studio">Product Studio</option>
                <option value="consultancy">Technical Consultancy</option>
                <option value="internal_engineering">Internal Engineering Team</option>
                <option value="other">Other</option>
              </Select>
              {errors.organizationType ? (
                <p role="alert" className="text-xs text-terracotta">
                  {errors.organizationType.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="company-size">Company size</Label>
              <Select
                id="company-size"
                aria-invalid={Boolean(errors.companySize)}
                {...register('companySize')}
              >
                <option value="1-5">1–5 people</option>
                <option value="6-20">6–20 people</option>
                <option value="21-50">21–50 people</option>
                <option value="51-200">51–200 people</option>
                <option value="200+">200+ people</option>
              </Select>
              {errors.companySize ? (
                <p role="alert" className="text-xs text-terracotta">
                  {errors.companySize.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="workspace-purpose">Primary workspace purpose</Label>
            <Select
              id="workspace-purpose"
              aria-invalid={Boolean(errors.workspacePurpose)}
              {...register('workspacePurpose')}
            >
              <option value="all_in_one">
                Full ScopeGuard Suite (Meetings, Decisions &amp; Scope Protection)
              </option>
              <option value="client_scope_protection">
                Client Scope Baseline &amp; Change Protection
              </option>
              <option value="meeting_to_requirements">
                Meeting-to-Requirements Extraction
              </option>
              <option value="change_control_audit">
                Decision Memory &amp; Approval Audit Trail
              </option>
            </Select>
            {errors.workspacePurpose ? (
              <p role="alert" className="text-xs text-terracotta">
                {errors.workspacePurpose.message}
              </p>
            ) : null}
          </div>

          <Button type="submit" disabled={isBusy} className="w-full">
            {isRedirecting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Entering workspace...
              </>
            ) : isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Creating organization...
              </>
            ) : (
              'Create Organization & Enter Workspace'
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
