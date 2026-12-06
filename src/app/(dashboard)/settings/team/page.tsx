import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { TeamManagementView } from '@/components/organizations/team-management-view';
import { Button } from '@/components/ui/button';
import { getServerAuthContext } from '@/lib/auth/session';
import { SupabaseOrganizationRepository } from '@/repositories/organizations/organization.repository';
import { OrganizationService } from '@/services/organizations/organization.service';

export const metadata: Metadata = {
  title: 'Team Management',
};

export const dynamic = 'force-dynamic';

export default async function TeamSettingsPage() {
  const auth = await getServerAuthContext();

  if (!auth.user || !auth.activeOrganization) {
    return null;
  }

  const service = new OrganizationService(new SupabaseOrganizationRepository());
  const { members, invitations } = await service.listTeamData(
    auth.activeOrganization.organizationId,
    auth.activeOrganization.role,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Team Management"
        description={`Manage collaborators, roles, and invitations for ${auth.activeOrganization.name}.`}
        status="implemented"
        statusLabel="Multi-Tenant RBAC"
        actions={
          <Link href="/settings">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Settings
            </Button>
          </Link>
        }
      />

      <TeamManagementView
        activeOrganization={auth.activeOrganization}
        currentUserId={auth.user.id}
        initialMembers={members}
        initialInvitations={invitations}
        nowIso={new Date().toISOString()}
      />
    </div>
  );
}
