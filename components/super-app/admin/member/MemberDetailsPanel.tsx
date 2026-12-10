'use client';
import { PhoneCopyButton } from '@/components/ui/CopyButton';

import { useState } from 'react';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { AdminAddProviderPanel } from '../panels/AdminAddProviderPanel';
import { useAdminMember, useModerateMember } from '@/hooks/useAdminMember';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { PermanentTag } from '../../PermanentTag';
import { SupportAvatar } from '../../support/SupportAvatar';
import { CustomerSections } from './CustomerSections';
import { Fact, Section, StatusBadges, formatDate } from './MemberParts';
import { MemberActions } from './MemberActions';
import { ProviderCommissionControl } from './ProviderCommissionControl';
import { ProviderAutoApproveControl } from './ProviderAutoApproveControl';
import { ProviderSetupControl } from './ProviderSetupControl';
import { ProviderSections } from './ProviderSections';
import { ProviderPunctualitySection } from './ProviderPunctualitySection';
import { ProviderKycSection } from './ProviderKycSection';
import { ModeratedReviewList } from './ModeratedReviewList';
import { TechnicianProviderControl } from './TechnicianProviderControl';

const ROLE_LABEL = { PROVIDER: 'Provider', TECHNICIAN: 'Technician', CUSTOMER: 'Customer' } as const;

/*
 * Right-hand "details" panel of a provider, technician or customer, opened from the name in a support
 * chat. Everything shown comes from the backend; the action buttons only ask it to act.
 */
export function MemberDetailsPanel({ adminId, memberId, onClose }: { adminId: string; memberId: string; onClose: () => void }) {
  const { data: member, isLoading, isError } = useAdminMember(adminId, memberId);
  const moderate = useModerateMember(adminId, memberId);
  const { canBanMembers, canManageTechnicians, canSetCommission, canViewKyc, canReviewKyc } = useStaffPermissions();
  // "Switch to Provider" on a technician: the provider form, filled in for them (owner, 2026-12-10).
  const [isMakingProvider, setIsMakingProvider] = useState(false);
  // Only someone with a technician side and no provider side yet; the office fills their provider form in.
  const canMakeProvider = Boolean(member?.technician) && !member?.provider && canReviewKyc;

  if (isMakingProvider && member)
    return (
      <AdminAddProviderPanel
        adminId={adminId}
        title="Switch to Provider"
        existing={{
          userId: member.id,
          mobileNumber: member.mobileNumber,
          name: member.name,
          districtId: member.districtId,
          upazilaId: member.upazilaId,
          addressDetail: member.addresses.find((address) => address.isDefault)?.addressText ?? member.addresses[0]?.addressText ?? '',
        }}
        onClose={() => setIsMakingProvider(false)}
      />
    );

  return (
    <SidePanelShell title={member ? ROLE_LABEL[member.role] : 'Details'} onClose={onClose}>
      {isLoading && <p className="text-[14px] font-medium text-muted">Loading details...</p>}
      {isError && <p className="text-[14px] font-medium text-[#d64545]">Could not load the details.</p>}
      {member && (
        <div>
          <div className="flex items-center gap-[14px] pb-[16px]">
            <SupportAvatar name={member.name || member.mobileNumber} photo={member.profilePhoto} sizeClass="size-[64px]" />
            <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
              <p className="truncate text-[18px] font-semibold tracking-[-0.36px] text-ink">{member.name || 'No name yet'}</p>
              {member.username && <p className="truncate text-[13px] font-medium text-muted">@{member.username}</p>}
              <StatusBadges status={member.status} isRestricted={member.isRestricted} />
              {member.provider?.isCompanyEmployee && <PermanentTag />}
              {member.provider?.providerStatus && member.provider.providerStatus !== 'ACTIVE' && (
                <span className="w-fit rounded-full bg-[#fde8e8] px-[8px] py-[2px] text-[12px] font-semibold text-[#d64545]">
                  {member.provider.providerStatus === 'BANNED' ? 'Provider banned' : 'Provider blocked'}
                </span>
              )}
            </div>
            {/* Right of the name: the provider form, prefilled with what is already known about them. */}
            {canMakeProvider && (
              <button
                type="button"
                onClick={() => setIsMakingProvider(true)}
                className="h-[36px] shrink-0 cursor-pointer self-start rounded-[10px] border border-chip bg-white px-[12px] text-[13px] font-semibold text-ink hover:bg-surface"
              >
                Switch to Provider
              </button>
            )}
          </div>

          <Section title="Contact">
            <Fact label="Phone"><span className="inline-flex items-center gap-[2px]">{member.mobileNumber}<PhoneCopyButton number={member.mobileNumber} /></span></Fact>
            {member.email && <Fact label="Email">{member.email}</Fact>}
            {member.area && <Fact label="Area">{member.area}</Fact>}
            {member.addresses.map((address) => (
              <Fact key={address.addressText} label={address.isDefault ? 'Address (default)' : 'Address'}>{address.addressText}</Fact>
            ))}
            <Fact label="Joined">{formatDate(member.createdAt)}</Fact>
            <Fact label="Number verified">{member.isVerified ? 'Yes' : 'No'}</Fact>
          </Section>

          {member.provider && (
            <ProviderCommissionControl
              adminId={adminId}
              memberId={member.id}
              commissionRate={member.provider.commissionRate}
              commissionIsCustom={member.provider.commissionIsCustom}
              globalCommissionRate={member.provider.globalCommissionRate}
              ownOrderChargeRate={member.provider.ownOrderChargeRate}
              globalOwnOrderChargeRate={member.provider.globalOwnOrderChargeRate}
              canChange={canSetCommission}
            />
          )}
          {member.provider && (
            <ProviderAutoApproveControl adminId={adminId} memberId={member.id} isOn={Boolean(member.provider.autoApproveRequests)} canChange={canSetCommission} />
          )}
          {/* Admin only: Permanent, auto-verified, profile, areas, skills (docs/permanent-providers.md). */}
          {member.provider && canSetCommission && <ProviderSetupControl adminId={adminId} member={member} />}
          {/* The provider's level section is hidden (owner, 2026-12-07): levels work on the server as saved. */}
          {member.provider && canViewKyc && <ProviderKycSection adminId={adminId} memberId={member.id} canReview={canReviewKyc} />}
          {member.provider && <ProviderPunctualitySection adminId={adminId} providerUserId={member.id} />}
          {member.provider && <ProviderSections provider={member.provider} adminId={adminId} providerUserId={member.id} />}
          {member.technician && <TechnicianProviderControl adminId={adminId} technician={member.technician} canChange={canManageTechnicians} />}
          {member.technician && (
            <Section title={`Customer reviews · ${member.technician.reviews.length}`}>
              <ModeratedReviewList reviews={member.technician.reviews} />
            </Section>
          )}
          {member.customer && <CustomerSections customer={member.customer} />}

          <MemberActions member={member} providerStatus={member.provider?.providerStatus} canBan={canBanMembers} isBusy={moderate.isPending} onAct={(action, reason) => moderate.mutate({ action, reason })} />

          {member.moderationLog.length > 0 && (
            <Section title="History">
              <ul className="flex flex-col gap-[6px]">
                {member.moderationLog.map((entry) => (
                  <li key={`${entry.action}-${entry.createdAt}`} className="text-[13px] font-medium text-ink">
                    <span className="font-semibold">{entry.action}</span> · {formatDate(entry.createdAt)}
                    {entry.reason && <span className="text-muted"> · {entry.reason}</span>}
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>
      )}
    </SidePanelShell>
  );
}
