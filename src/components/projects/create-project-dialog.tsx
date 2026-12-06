'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { ModalDialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { createProjectSchema, type CreateProjectSchema } from '@/lib/validations/project';
import type { OrganizationMemberRecord } from '@/repositories/organizations/organization.repository';
import type { Project } from '@/types';

interface CreateProjectDialogProps {
  open: boolean;
  onClose: () => void;
  currentUserId: string;
  orgMembers: OrganizationMemberRecord[];
  onCreated: (project: Project) => void;
}

export function CreateProjectDialog({
  open,
  onClose,
  currentUserId,
  orgMembers,
  onCreated,
}: CreateProjectDialogProps) {
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [assignedIds, setAssignedIds] = React.useState<string[]>([]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(createProjectSchema),
    mode: 'onBlur',
    defaultValues: {
      name: '',
      description: '',
      clientName: '',
      clientContactEmail: '',
      projectType: 'software_delivery' as const,
      status: 'planning' as const,
      startDate: '',
      expectedDeadline: '',
      estimatedBudget: '',
      currency: 'USD' as const,
      priority: 'medium' as const,
      ownerUserId: currentUserId,
      assignedMemberIds: [] as string[],
      goals: '',
      notes: '',
      progressPercent: 0,
    },
  });

  const toggleMember = (userId: string) => {
    setAssignedIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId],
    );
  };

  const onSubmit = async (values: CreateProjectSchema) => {
    setServerError(null);
    try {
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...values,
          assignedMemberIds: assignedIds,
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setServerError(payload?.error?.message ?? 'Unable to create project.');
        return;
      }

      onCreated(payload.project);
      setAssignedIds([]);
      reset();
      onClose();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to create project.');
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      titleId="create-project-title"
      title="Create Project"
      description="Create a new multi-tenant project workspace inside your active organization."
      className="w-[min(94vw,46rem)] max-h-[88dvh] overflow-y-auto"
    >
      {serverError ? (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-terracotta/50 bg-terracotta/15 px-3.5 py-2.5 text-xs text-charcoal"
        >
          {serverError}
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="project-name">
              Project name <span aria-hidden="true">*</span>
            </Label>
            <Input
              id="project-name"
              placeholder="e.g., Meridian Client Portal"
              aria-invalid={Boolean(errors.name)}
              {...register('name')}
            />
            {errors.name ? (
              <p role="alert" className="text-xs text-terracotta">
                {errors.name.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="client-name">
              Client / company name <span aria-hidden="true">*</span>
            </Label>
            <Input
              id="client-name"
              placeholder="e.g., Meridian Freight Corp"
              aria-invalid={Boolean(errors.clientName)}
              {...register('clientName')}
            />
            {errors.clientName ? (
              <p role="alert" className="text-xs text-terracotta">
                {errors.clientName.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="client-email">Client contact email (optional)</Label>
            <Input
              id="client-email"
              type="email"
              placeholder="sponsor@client.com"
              aria-invalid={Boolean(errors.clientContactEmail)}
              {...register('clientContactEmail')}
            />
            {errors.clientContactEmail ? (
              <p role="alert" className="text-xs text-terracotta">
                {errors.clientContactEmail.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="project-type">Project type</Label>
            <Select id="project-type" {...register('projectType')}>
              <option value="software_delivery">Software Delivery</option>
              <option value="web_platform">Web Platform</option>
              <option value="mobile_app">Mobile Application</option>
              <option value="saas_mvp">SaaS MVP</option>
              <option value="enterprise_integration">Enterprise Integration</option>
              <option value="design_system">Design &amp; Product</option>
              <option value="consulting">Advisory &amp; Discovery</option>
              <option value="other">Other</option>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="project-status">Initial status</Label>
            <Select id="project-status" {...register('status')}>
              <option value="draft">Draft</option>
              <option value="planning">Planning</option>
              <option value="active">Active</option>
              <option value="on_hold">On Hold</option>
              <option value="completed">Completed</option>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="start-date">Start date</Label>
            <Input id="start-date" type="date" {...register('startDate')} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="expected-deadline">Expected deadline</Label>
            <Input
              id="expected-deadline"
              type="date"
              aria-invalid={Boolean(errors.expectedDeadline)}
              {...register('expectedDeadline')}
            />
            {errors.expectedDeadline ? (
              <p role="alert" className="text-xs text-terracotta">
                {errors.expectedDeadline.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="estimated-budget">Estimated budget (optional)</Label>
            <Input
              id="estimated-budget"
              type="number"
              min="0"
              step="0.01"
              placeholder="25000"
              aria-invalid={Boolean(errors.estimatedBudget)}
              {...register('estimatedBudget')}
            />
            {errors.estimatedBudget ? (
              <p role="alert" className="text-xs text-terracotta">
                {errors.estimatedBudget.message}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="project-currency">Currency</Label>
              <Select id="project-currency" {...register('currency')}>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
                <option value="INR">INR</option>
                <option value="CAD">CAD</option>
                <option value="AUD">AUD</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="project-priority">Priority</Label>
              <Select id="project-priority" {...register('priority')}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="project-owner">Project owner</Label>
            <Select id="project-owner" {...register('ownerUserId')}>
              {orgMembers.map((member) => (
                <option key={member.userId} value={member.userId}>
                  {member.fullName || member.email} ({member.role})
                </option>
              ))}
            </Select>
          </div>
        </div>

        {orgMembers.length > 0 ? (
          <fieldset className="space-y-2 rounded-xl border border-beige bg-canvas p-3.5">
            <legend className="px-1 text-xs font-medium text-charcoal">
              Assigned team members
            </legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {orgMembers.map((member) => (
                <label
                  key={member.userId}
                  className="flex min-h-9 items-center gap-2.5 rounded-lg border border-beige bg-surface px-3 py-1.5 text-xs text-charcoal cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={assignedIds.includes(member.userId)}
                    onChange={() => toggleMember(member.userId)}
                    className="h-4 w-4 accent-olive"
                  />
                  <span className="truncate">{member.fullName || member.email}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}

        <div className="space-y-1.5">
          <Label htmlFor="project-description">Project description</Label>
          <Textarea
            id="project-description"
            rows={2}
            placeholder="Concise summary of project context and boundaries..."
            {...register('description')}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="project-goals">Project goals</Label>
            <Textarea
              id="project-goals"
              rows={2}
              placeholder="Primary outcomes expected by client..."
              {...register('goals')}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="project-notes">Additional notes</Label>
            <Textarea
              id="project-notes"
              rows={2}
              placeholder="Stakeholder constraints or delivery notes..."
              {...register('notes')}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-beige pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Creating project...
              </>
            ) : (
              'Create Project'
            )}
          </Button>
        </div>
      </form>
    </ModalDialog>
  );
}
