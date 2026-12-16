import { useState } from 'react';
import { Copy, KeyRound, Trash2, UserMinus } from 'lucide-react';
import { Avatar } from './Avatar';
import { ConfirmDialog } from './ConfirmDialog';
import { useToast } from '../contexts/ToastContext';
import { apiClient } from '../services/apiClient';
import type { MemberRole, ProjectInvitation, ProjectMember } from '../types';
import { formatShortDate } from '../utils/projectMetrics';

interface ProjectMembersTabProps {
  projectId: string;
  members: ProjectMember[];
  invitations: ProjectInvitation[];
  memberRole: MemberRole;
  currentUserId: string;
  onMembersChange: (members: ProjectMember[]) => void;
  onInvitationsChange: (invitations: ProjectInvitation[]) => void;
}

export function ProjectMembersTab({
  projectId,
  members,
  invitations,
  memberRole,
  currentUserId,
  onMembersChange,
  onInvitationsChange,
}: ProjectMembersTabProps) {
  const { showToast } = useToast();
  const isOwner = memberRole === 'owner';

  const [generatingRole, setGeneratingRole] = useState<'member' | 'mentor' | null>(null);
  const [latestCode, setLatestCode] = useState<{
    code: string;
    role: 'member' | 'mentor';
  } | null>(null);
  const [removingMember, setRemovingMember] = useState<ProjectMember | null>(null);
  const [revokingInvite, setRevokingInvite] = useState<ProjectInvitation | null>(null);
  const [busy, setBusy] = useState(false);

  const handleGenerateCode = async (invitedRole: 'member' | 'mentor') => {
    setGeneratingRole(invitedRole);
    try {
      const result = await apiClient.createInvitation(projectId, {
        invited_role: invitedRole,
        expires_in_days: 7,
      });
      setLatestCode({ code: result.code, role: invitedRole });
      onInvitationsChange([result.invitation, ...invitations]);
      showToast(
        `${invitedRole === 'mentor' ? 'Faculty mentor' : 'Student'} invitation code generated`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to generate code', 'error');
    } finally {
      setGeneratingRole(null);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      showToast('Invitation code copied to clipboard', 'success');
    } catch {
      showToast('Copy the code manually from the box', 'info');
    }
  };

  const handleConfirmRemoveMember = async () => {
    if (!removingMember) return;
    setBusy(true);
    try {
      await apiClient.removeMember(projectId, removingMember.user_id);
      onMembersChange(members.filter((m) => m.user_id !== removingMember.user_id));
      showToast(`${removingMember.profile.full_name} removed from project`, 'success');
      setRemovingMember(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to remove member', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmRevokeInvite = async () => {
    if (!revokingInvite) return;
    setBusy(true);
    try {
      const updated = await apiClient.revokeInvitation(projectId, revokingInvite.id);
      onInvitationsChange(invitations.map((inv) => (inv.id === updated.id ? updated : inv)));
      showToast('Invitation revoked', 'success');
      setRevokingInvite(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to revoke invitation', 'error');
    } finally {
      setBusy(false);
    }
  };

  const activeInvitations = invitations.filter(
    (inv) => !inv.revoked_at && new Date(inv.expires_at) > new Date()
  );

  return (
    <div className="space-y-8">
      {/* Members Directory */}
      <section className="rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20]">
        <div className="px-6 py-4 border-b border-[#E5E7EB] dark:border-[#2A2D32] flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-[#171717] dark:text-[#F4F4F5]">
              Team members & mentors
            </h2>
            <p className="text-xs text-[#737373] dark:text-[#A1A1AA] mt-0.5">
              {members.length} {members.length === 1 ? 'person' : 'people'} in this project
            </p>
          </div>
        </div>

        <ul className="divide-y divide-[#E5E7EB] dark:divide-[#2A2D32]">
          {members.map((member) => (
            <li
              key={member.id}
              className="px-6 py-4 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Avatar
                  name={member.profile.full_name}
                  url={member.profile.avatar_url}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#171717] dark:text-[#F4F4F5] truncate">
                    {member.profile.full_name}
                    {member.user_id === currentUserId ? ' (You)' : ''}
                  </p>
                  <p className="text-xs text-[#737373] dark:text-[#A1A1AA] capitalize">
                    {member.member_role === 'mentor'
                      ? 'Faculty Mentor'
                      : member.member_role === 'owner'
                      ? 'Project Owner'
                      : 'Student Member'}{' '}
                    · Joined {formatShortDate(member.joined_at)}
                  </p>
                </div>
              </div>

              {isOwner && member.member_role !== 'owner' && (
                <button
                  type="button"
                  onClick={() => setRemovingMember(member)}
                  aria-label={`Remove ${member.profile.full_name}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] text-[#737373] dark:text-[#A1A1AA] hover:text-red-600 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-900/60"
                >
                  <UserMinus className="h-3.5 w-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      {/* Owner Invitation Code Generator */}
      {isOwner && (
        <section className="rounded-lg border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#171717] dark:text-[#F4F4F5]">
                Invitation codes
              </h2>
              <p className="text-xs text-[#737373] dark:text-[#A1A1AA] mt-0.5">
                Generate separate 7-day invitation codes for student teammates and faculty mentors.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={generatingRole !== null}
                onClick={() => handleGenerateCode('member')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#4F46E5] hover:bg-[#4338CA] dark:bg-[#818CF8] dark:text-[#111315] text-white whitespace-nowrap disabled:opacity-60"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>
                  {generatingRole === 'member' ? 'Generating...' : 'Student invite code'}
                </span>
              </button>
              <button
                type="button"
                disabled={generatingRole !== null}
                onClick={() => handleGenerateCode('mentor')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] text-[#171717] dark:text-[#F4F4F5] hover:bg-[#F8F9FA] dark:hover:bg-[#111315] whitespace-nowrap disabled:opacity-60"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>
                  {generatingRole === 'mentor' ? 'Generating...' : 'Faculty mentor code'}
                </span>
              </button>
            </div>
          </div>

          {latestCode && (
            <div className="rounded-md border border-[#4F46E5]/30 dark:border-[#818CF8]/30 bg-[#4F46E5]/[0.04] dark:bg-[#818CF8]/[0.06] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs text-[#737373] dark:text-[#A1A1AA]">
                  New {latestCode.role === 'mentor' ? 'Faculty Mentor' : 'Student Member'} code
                  (shown once — copy before leaving):
                </p>
                <p className="mt-1 font-mono-tabular text-lg font-semibold tracking-wider text-[#171717] dark:text-[#F4F4F5]">
                  {latestCode.code}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopyCode(latestCode.code)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#E5E7EB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#191C20] text-[#171717] dark:text-[#F4F4F5]"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy code</span>
              </button>
            </div>
          )}

          <div className="pt-2 border-t border-[#E5E7EB] dark:border-[#2A2D32]">
            <h3 className="text-xs font-medium text-[#737373] dark:text-[#A1A1AA] mb-3">
              Active invitations ({activeInvitations.length})
            </h3>
            {activeInvitations.length === 0 ? (
              <p className="text-sm text-[#737373] dark:text-[#A1A1AA]">
                No active invitation codes. Generate one above when you are ready to invite
                collaborators.
              </p>
            ) : (
              <ul className="divide-y divide-[#E5E7EB] dark:divide-[#2A2D32]">
                {activeInvitations.map((inv) => (
                  <li
                    key={inv.id}
                    className="py-3 flex items-center justify-between gap-4 text-sm"
                  >
                    <div>
                      <p className="font-medium text-[#171717] dark:text-[#F4F4F5]">
                        {inv.invited_role === 'mentor'
                          ? 'Faculty Mentor Invitation'
                          : 'Student Member Invitation'}
                      </p>
                      <p className="text-xs text-[#737373] dark:text-[#A1A1AA] font-mono-tabular">
                        Created {formatShortDate(inv.created_at)} · Expires{' '}
                        {formatShortDate(inv.expires_at)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRevokingInvite(inv)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Revoke</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      <ConfirmDialog
        open={Boolean(removingMember)}
        title="Remove team member"
        description={
          removingMember
            ? `Remove ${removingMember.profile.full_name} from this project? They will immediately lose access to tasks and discussions.`
            : ''
        }
        confirmLabel="Remove member"
        busy={busy}
        onConfirm={handleConfirmRemoveMember}
        onCancel={() => setRemovingMember(null)}
      />

      <ConfirmDialog
        open={Boolean(revokingInvite)}
        title="Revoke invitation code"
        description="Revoking this invitation code prevents anyone from joining the project with it."
        confirmLabel="Revoke code"
        busy={busy}
        onConfirm={handleConfirmRevokeInvite}
        onCancel={() => setRevokingInvite(null)}
      />
    </div>
  );
}
