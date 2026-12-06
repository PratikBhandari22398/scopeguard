import type { ProjectMemberRole, ProjectPriority, ProjectStatus } from './database';

export interface ProjectMember {
  id: string;
  projectId: string;
  userId: string;
  fullName: string | null;
  email: string;
  role: ProjectMemberRole;
  createdAt: string;
}

export interface Project {
  id: string;
  organizationId: string;
  name: string;
  clientName: string;
  clientContactEmail: string | null;
  projectType: string;
  description: string | null;
  status: ProjectStatus;
  startDate: string | null;
  expectedDeadline: string | null;
  estimatedBudget: number | null;
  currency: string;
  priority: ProjectPriority;
  ownerUserId: string | null;
  ownerName: string | null;
  ownerEmail: string | null;
  goals: string | null;
  notes: string | null;
  progressPercent: number;
  activeScopeVersionId: string | null;
  archivedAt: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  members: ProjectMember[];
  isDemoData?: boolean;
}

export interface ProjectListQuery {
  search?: string;
  status?: ProjectStatus | 'all';
  sortBy?: 'updated_at' | 'created_at' | 'expected_deadline';
  page?: number;
  pageSize?: number;
  includeArchived?: boolean;
}

export interface PaginatedProjectsResult {
  items: Project[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CreateProjectInput {
  name: string;
  description?: string | null;
  clientName: string;
  clientContactEmail?: string | null;
  projectType?: string;
  status?: ProjectStatus;
  startDate?: string | null;
  expectedDeadline?: string | null;
  estimatedBudget?: number | null;
  currency?: string;
  priority?: ProjectPriority;
  ownerUserId?: string | null;
  assignedMemberIds?: string[];
  goals?: string | null;
  notes?: string | null;
  progressPercent?: number;
}

export interface UpdateProjectInput {
  name?: string;
  description?: string | null;
  clientName?: string;
  clientContactEmail?: string | null;
  projectType?: string;
  status?: ProjectStatus;
  startDate?: string | null;
  expectedDeadline?: string | null;
  estimatedBudget?: number | null;
  currency?: string;
  priority?: ProjectPriority;
  ownerUserId?: string | null;
  goals?: string | null;
  notes?: string | null;
  progressPercent?: number;
}
