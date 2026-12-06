import type { ProjectStatus } from './database';

export interface Project {
  id: string;
  organizationId: string;
  name: string;
  clientName: string;
  description: string | null;
  status: ProjectStatus;
  activeScopeVersionId: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  isDemoData?: boolean;
}

export interface CreateProjectInput {
  name: string;
  clientName: string;
  description?: string;
  status?: ProjectStatus;
}

export interface UpdateProjectInput {
  name?: string;
  clientName?: string;
  description?: string | null;
  status?: ProjectStatus;
}
