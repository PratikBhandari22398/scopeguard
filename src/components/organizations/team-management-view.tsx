'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Copy,
  Info,
  Loader2,
  MailPlus,
  RefreshCw,
  Trash2,
  UserMinus,
  Users,
} from 'lucide-react';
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
import type { OrganizationMembershipSummary } from '@/lib/auth/session';
import { formatDateShort } from '@/lib/utils/format';
import {
  inviteMemberSchema,
  type InviteMemberInput,
} from '@/lib/validations/organization';
import type {
  OrganizationInvitationRecord,
  OrganizationMemberRecord,
} from '@/repositories/organizations/organization.repository';

interface TeamManagementViewProps {
  activeOrganization: OrganizationMembershipSummary;
  currentUserId: string;
  initialMembers: OrganizationMemberRecord[];
  initialInvitations: OrganizationInvitationRecord[];
  nowIso: string;
}

export function TeamManagementView({
  activeOrganization,
  currentUserId,
  initialMembers,
  initialInvitations,
  nowIso,
}: TeamManagementViewProps) {
  const router = useRouter();
  const [members, setMembers] = React.useState(initialMembers);
  const [invitations, setInvitations] = React.useState(initialInvitations);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [inviteNotice, setInviteNotice] = React.useState<{
    message: string;
    acceptUrl: string;
  } | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = React.useState(false);

  const canManage =
    activeOrganization.role === 'owner' || activeOrganization.role === 'admin';

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<InviteMemberInput>({
    resolver: zodResolver(inviteMemberSchema),
    mode: 'onBlur',
    defaultValues: { email: '', role: 'member' },
  });

  const refreshTeamData = async () => {
    const res = await fetch('/api/organizations/members');
    if (res.ok) {
      const data = await res.json();
      setMembers(data.members ?? []);
      setInvitations(data.invitations ?? []);
    }
    router.refresh();
  };

  const onInviteSubmit = async (values: InviteMemberInput) => {
    setActionError(null);
    setInviteNotice(null);

    try {
      const response = await fetch('/api/organizations/invitations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setActionError(payload?.error?.message ?? 'Unable to create invitation.');
        return;
      }

      const fullAcceptUrl = `${window.location.origin}${payload.acceptPath}`;
      setInviteNotice({
        message:
          payload.emailDeliveryNote ??
          'Invitation created. Share the secure link below with your teammate.',
        acceptUrl: fullAcceptUrl,
      });
      reset();
      await refreshTeamData();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to create invitation.');
    }
  };

  const handleResendInvitation = async (invitationId: string) => {
    setActionError(null);
    setInviteNotice(null);
    setBusyId(invitationId);

    try {
      const response = await fetch(
        `/api/organizations/invitations/${invitationId}/resend`,
        { method: 'POST' },
      );
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setActionError(payload?.error?.message ?? 'Unable to resend invitation.');
        return;
      }

      const fullAcceptUrl = `${window.location.origin}${payload.acceptPath}`;
      setInviteNotice({
        message: payload.emailDeliveryNote ?? 'Invitation rotated and extended.',
        acceptUrl: fullAcceptUrl,
      });
      await refreshTeamData();
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelInvitation = async (invitationId: string) => {
    setActionError(null);
    setBusyId(invitationId);

    try {
      const response = await fetch(`/api/organizations/invitations/${invitationId}`, {
        method: 'DELETE',
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setActionError(payload?.error?.message ?? 'Unable to cancel invitation.');
        return;
      }
      await refreshTeamData();
    } finally {
      setBusyId(null);
    }
  };

  const handleRoleChange = async (memberId: string, role: 'admin' | 'member') => {
    setActionError(null);
    setBusyId(memberId);

    try {
      const response = await fetch(`/api/organizations/members/${memberId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setActionError(payload?.error?.message ?? 'Unable to update member role.');
        return;
      }
      await refreshTeamData();
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    setActionError(null);
    setBusyId(memberId);

    try {
      const response = await fetch(`/api/organizations/members/${memberId}`, {
        method: 'DELETE',
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setActionError(payload?.error?.message ?? 'Unable to remove member.');
        return;
      }
      await refreshTeamData();
    } finally {
      setBusyId(null);
    }
  };

  const copyAcceptUrl = async (url: string) => {
    await navigator.clipboard.writeText(url);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div
        role="status"
        className="flex items-start gap-2.5 rounded-xl border border-beige bg-ivory px-4 py-3 text-sm text-graphite"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-olive" aria-hidden="true" />
        <div>
          <span className="font-medium text-charcoal">
            Invitation Email Delivery Status:{' '}
          </span>
          <span>
            Secure token-hashed invitations are stored in PostgreSQL, but automated
            Supabase invitation emails are not configured without SMTP + server
            service-role configuration. Generated invite links can be shared securely with
            your teammate.
          </span>
        </div>
      </div>

      {actionError ? (
        <div
          role="alert"
          className="rounded-xl border border-terracotta/50 bg-terracotta/15 px-4 py-3 text-sm text-charcoal"
        >
          {actionError}
        </div>
      ) : null}

      {inviteNotice ? (
        <div
          role="status"
          className="space-y-2.5 rounded-xl border border-olive/35 bg-sage/45 p-4 text-sm text-charcoal"
        >
          <p>{inviteNotice.message}</p>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <code className="flex-1 overflow-x-auto rounded-lg border border-beige bg-surface px-3 py-2 font-mono text-xs text-charcoal">
              {inviteNotice.acceptUrl}
            </code>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => copyAcceptUrl(inviteNotice.acceptUrl)}
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              {copiedUrl ? 'Copied' : 'Copy Invite Link'}
            </Button>
          </div>
        </div>
      ) : null}

      {canManage ? (
        <Card>
          <CardHeader className="border-b border-beige">
            <CardTitle className="flex items-center gap-2">
              <MailPlus className="h-4 w-4 text-olive" aria-hidden="true" />
              Invite Team Member
            </CardTitle>
            <CardDescription>
              Invite a collaborator to{' '}
              <span className="font-medium">{activeOrganization.name}</span>. Invitations
              expire after 7 days.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-5">
            <form
              onSubmit={handleSubmit(onInviteSubmit)}
              noValidate
              className="grid gap-4 sm:grid-cols-[1fr_11rem_auto] sm:items-end"
            >
              <div className="space-y-1.5">
                <Label htmlFor="invite-email">Teammate email</Label>
                <Input
                  id="invite-email"
                  type="email"
                  placeholder="teammate@company.com"
                  aria-invalid={Boolean(errors.email)}
                  {...register('email')}
                />
                {errors.email ? (
                  <p role="alert" className="text-xs text-terracotta">
                    {errors.email.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="invite-role">Role</Label>
                <Select id="invite-role" {...register('role')}>
                  <option value="member">Member</option>
                  <option value="admin">Admin</option>
                </Select>
              </div>

              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Creating...
                  </>
                ) : (
                  'Create Invitation'
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader className="border-b border-beige">
          <CardTitle className="flex items-center gap-2">
            <Users className="h-4 w-4 text-olive" aria-hidden="true" />
            Members &amp; Invitations ({members.length} active, {invitations.length}{' '}
            invitations)
          </CardTitle>
          <CardDescription>
            Role permissions are enforced by PostgreSQL RLS and server authorization
            handlers.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto pt-4">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <caption className="visually-hidden">
              Organization members and invitations
            </caption>
            <thead>
              <tr className="border-b border-beige text-xs uppercase tracking-wider text-muted">
                <th scope="col" className="py-2.5 pr-4 font-medium">
                  Member Name
                </th>
                <th scope="col" className="py-2.5 pr-4 font-medium">
                  Email
                </th>
                <th scope="col" className="py-2.5 pr-4 font-medium">
                  Role
                </th>
                <th scope="col" className="py-2.5 pr-4 font-medium">
                  Invitation Status
                </th>
                <th scope="col" className="py-2.5 pr-4 font-medium">
                  Joined / Expires
                </th>
                {canManage ? (
                  <th scope="col" className="py-2.5 text-right font-medium">
                    Actions
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-beige">
              {members.map((member) => {
                const isSelf = member.userId === currentUserId;
                const canModifyMember = canManage && member.role !== 'owner' && !isSelf;

                return (
                  <tr key={member.id}>
                    <td className="py-3.5 pr-4 font-medium text-charcoal">
                      {member.fullName || 'Workspace Member'}
                      {isSelf ? (
                        <span className="ml-2 text-xs font-normal text-muted">(You)</span>
                      ) : null}
                    </td>
                    <td className="py-3.5 pr-4 text-graphite">{member.email}</td>
                    <td className="py-3.5 pr-4">
                      {canModifyMember ? (
                        <Select
                          aria-label={`Change role for ${member.email}`}
                          value={member.role}
                          disabled={busyId === member.id}
                          onChange={(e) =>
                            handleRoleChange(
                              member.id,
                              e.target.value as 'admin' | 'member',
                            )
                          }
                          className="min-h-9 w-28 py-1 text-xs"
                        >
                          <option value="member">Member</option>
                          <option value="admin">Admin</option>
                        </Select>
                      ) : (
                        <Badge tone="sage" className="capitalize">
                          {member.role}
                        </Badge>
                      )}
                    </td>
                    <td className="py-3.5 pr-4">
                      <Badge tone="sage">Active</Badge>
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-muted">
                      Joined {formatDateShort(member.joinedAt)}
                    </td>
                    {canManage ? (
                      <td className="py-3.5 text-right">
                        {canModifyMember ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="terracotta"
                            disabled={busyId === member.id}
                            onClick={() => handleRemoveMember(member.id)}
                          >
                            <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
                            Remove
                          </Button>
                        ) : (
                          <span className="text-xs text-muted">—</span>
                        )}
                      </td>
                    ) : null}
                  </tr>
                );
              })}

              {invitations.map((inv) => {
                const isExpired =
                  inv.status === 'pending' &&
                  new Date(inv.expiresAt).getTime() <= new Date(nowIso).getTime();
                const effectiveStatus = isExpired ? 'expired' : inv.status;

                return (
                  <tr key={inv.id} className="bg-ivory/35">
                    <td className="py-3.5 pr-4 text-muted">Pending invitee</td>
                    <td className="py-3.5 pr-4 text-graphite">{inv.email}</td>
                    <td className="py-3.5 pr-4">
                      <Badge tone="beige" className="capitalize">
                        {inv.role}
                      </Badge>
                    </td>
                    <td className="py-3.5 pr-4">
                      <Badge
                        tone={
                          effectiveStatus === 'pending'
                            ? 'olive'
                            : effectiveStatus === 'accepted'
                              ? 'sage'
                              : 'terracotta'
                        }
                        className="capitalize"
                      >
                        {effectiveStatus}
                      </Badge>
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-muted">
                      Expires {formatDateShort(inv.expiresAt)}
                    </td>
                    {canManage ? (
                      <td className="py-3.5 text-right">
                        {effectiveStatus === 'pending' ||
                        effectiveStatus === 'expired' ? (
                          <div className="inline-flex flex-wrap justify-end gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={busyId === inv.id}
                              onClick={() => handleResendInvitation(inv.id)}
                            >
                              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                              Resend
                            </Button>
                            {inv.status === 'pending' ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="terracotta"
                                disabled={busyId === inv.id}
                                onClick={() => handleCancelInvitation(inv.id)}
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                Cancel
                              </Button>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-xs text-muted">—</span>
                        )}
                      </td>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
