import { NextResponse } from 'next/server';
import {
  handleOrganizationApiError,
  requireActiveOrgApiAuth,
} from '@/lib/auth/api-guard';
import { SupabaseOrganizationRepository } from '@/repositories/organizations/organization.repository';
import { OrganizationService } from '@/services/organizations/organization.service';

export async function GET() {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const service = new OrganizationService(new SupabaseOrganizationRepository());
    const data = await service.listTeamData(
      auth.activeOrganization.organizationId,
      auth.activeOrganization.role,
    );
    return NextResponse.json({
      organization: auth.activeOrganization,
      ...data,
    });
  } catch (error) {
    return handleOrganizationApiError(error);
  }
}
