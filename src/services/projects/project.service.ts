import type { ProjectRepository } from '@/repositories/projects/project.repository';
import { createProjectSchema, updateProjectSchema } from '@/lib/validations/project';
import type { CreateProjectInput, Project, UpdateProjectInput } from '@/types';

export class ProjectService {
  constructor(private readonly projectRepository: ProjectRepository) {}

  async listProjects(organizationId: string): Promise<Project[]> {
    return this.projectRepository.listByOrganization(organizationId);
  }

  async getProject(projectId: string): Promise<Project | null> {
    return this.projectRepository.findById(projectId);
  }

  async createProject(
    organizationId: string,
    input: CreateProjectInput,
  ): Promise<Project> {
    const validated = createProjectSchema.parse(input);
    return this.projectRepository.create(organizationId, validated);
  }

  async updateProject(projectId: string, input: UpdateProjectInput): Promise<Project> {
    const validated = updateProjectSchema.parse(input);
    return this.projectRepository.update(projectId, validated);
  }
}
