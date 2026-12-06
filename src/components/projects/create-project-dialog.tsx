'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { ModalDialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { createProjectSchema, type CreateProjectSchema } from '@/lib/validations/project';
import type { Project } from '@/types';

interface CreateProjectDialogProps {
  open: boolean;
  onClose: () => void;
  onCreatedPreview: (project: Project) => void;
}

export function CreateProjectDialog({
  open,
  onClose,
  onCreatedPreview,
}: CreateProjectDialogProps) {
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
      clientName: '',
      description: '',
      status: 'active' as const,
    },
  });

  const onSubmit = async (values: CreateProjectSchema) => {
    const now = new Date().toISOString();
    const previewProject: Project = {
      id: crypto.randomUUID(),
      organizationId: '00000000-0000-4000-8000-000000000001',
      name: values.name,
      clientName: values.clientName,
      description: values.description || null,
      status: values.status,
      activeScopeVersionId: null,
      createdBy: null,
      createdAt: now,
      updatedAt: now,
      isDemoData: true,
    };

    onCreatedPreview(previewProject);
    reset();
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      titleId="create-project-title"
      title="Create Project (Preview)"
      description="Validated with Zod & React Hook Form. Added to local preview state only until Supabase persistence is connected in Phase 2."
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="project-name">
            Project name <span aria-hidden="true">*</span>
          </Label>
          <Input
            id="project-name"
            placeholder="e.g., Meridian Supply Chain Portal"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'project-name-error' : undefined}
            {...register('name')}
          />
          {errors.name ? (
            <p id="project-name-error" role="alert" className="text-xs text-terracotta">
              {errors.name.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="client-name">
            Client organization <span aria-hidden="true">*</span>
          </Label>
          <Input
            id="client-name"
            placeholder="e.g., Meridian Freight Corp"
            aria-invalid={Boolean(errors.clientName)}
            aria-describedby={errors.clientName ? 'client-name-error' : undefined}
            {...register('clientName')}
          />
          {errors.clientName ? (
            <p id="client-name-error" role="alert" className="text-xs text-terracotta">
              {errors.clientName.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="project-status">Initial status</Label>
          <Select id="project-status" {...register('status')}>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="completed">Completed</option>
            <option value="archived">Archived</option>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="project-description">Scope summary</Label>
          <Textarea
            id="project-description"
            rows={3}
            placeholder="Brief description of initial project boundaries and goals..."
            aria-invalid={Boolean(errors.description)}
            aria-describedby={
              errors.description ? 'project-description-error' : undefined
            }
            {...register('description')}
          />
          {errors.description ? (
            <p
              id="project-description-error"
              role="alert"
              className="text-xs text-terracotta"
            >
              {errors.description.message}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-beige pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            Add Preview Project
          </Button>
        </div>
      </form>
    </ModalDialog>
  );
}
