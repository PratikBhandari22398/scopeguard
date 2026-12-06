import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { ProfileSettingsForm } from '@/components/auth/profile-settings-form';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { getServerAuthContext } from '@/lib/auth/session';

export const metadata: Metadata = {
  title: 'Profile Settings',
};

export const dynamic = 'force-dynamic';

export default async function ProfileSettingsPage() {
  const auth = await getServerAuthContext();

  if (!auth.user) {
    return null;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile Settings"
        description="Update your personal display name and profile information."
        status="implemented"
        statusLabel="Supabase Profile"
        actions={
          <Link href="/settings">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Settings
            </Button>
          </Link>
        }
      />

      <ProfileSettingsForm profile={auth.user} />
    </div>
  );
}
