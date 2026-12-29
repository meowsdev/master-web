'use client';
import { PhoneCopyButton } from '@/components/ui/CopyButton';

import { useState } from 'react';
import { SidePanelShell } from '@/components/modals/SidePanelShell';
import { AdminAddPartnerPanel } from '../panels/AdminAddPartnerPanel';
import { useAdminMember, useModerateMember } from '@/hooks/useAdminMember';
import { useStaffPermissions } from '@/hooks/useStaffPermissions';
import { MemberVerifyTick } from '../../MemberVerifyTick';
import { MemberKindMark, MemberKindMarks } from '../../MemberKindMark';
import { PermanentTag } from '../../PermanentTag';
import { SupportAvatar } from '../../support/SupportAvatar';
import { ClientSections } from './ClientSections';
import { Fact, Section, StatusBadges, formatDate } from './MemberParts';
import { MemberActions } from './MemberActions';
import { MemberPayVerifiedControl } from './MemberPayVerifiedControl';
import { PartnerBalanceReminder } from './PartnerBalanceReminder';
import { PartnerCommissionControl } from './PartnerCommissionControl';
import { PartnerDueLimitControl } from './PartnerDueLimitControl';
import { PartnerAutoApproveControl } from './PartnerAutoApproveControl';
import { PartnerSetupControl } from './PartnerSetupControl';
import { PartnerSections } from './PartnerSections';
import { PartnerPunctualitySection } from './PartnerPunctualitySection';
import { PartnerKycSection } from './PartnerKycSection';
import { ModeratedReviewList } from './ModeratedReviewList';
import { SpecialistPartnerControl } from './SpecialistPartnerControl';
import { roleLabelsFor } from '@/lib/role-labels';
import { useT } from '@/lib/i18n';

const ROLE_LABEL = roleLabelsFor('PARTNER', 'SPECIALIST', 'CLIENT');

/*
 * Right-hand "details" panel of a partner, specialist or client, opened from the name in a support
 * chat. Everything shown comes from the backend; the action buttons only ask it to act.
 */
export function MemberDetailsPanel({ adminId, memberId, onClose }: { adminId: string; memberId: string; onClose: () => void }) {
  const t = useT();
  const { data: member, isLoading, isError } = useAdminMember(adminId, memberId);
  const moderate = useModerateMember(adminId, memberId);
  const { canBanMembers, canManageSpecialists, canSetCommission, canViewKyc, canReviewKyc, canManageDues } = useStaffPermissions();
  // "Switch to Partner" on a specialist: the partner form, filled in for them (owner, 2026-12-10).
  const [isMakingPartner, setIsMakingPartner] = useState(false);
  // Only someone with a specialist side and no partner side yet; the office fills their partner form in.
  const canMakePartner = Boolean(member?.specialist) && !member?.partner && canReviewKyc;

  if (isMakingPartner && member)
    return (
      <AdminAddPartnerPanel
        adminId={adminId}
        title={t('Switch to Partner')}
        existing={{
          userId: member.id,
          mobileNumber: member.mobileNumber,
          name: member.name,
          districtId: member.districtId,
          upazilaId: member.upazilaId,
          addressDetail: member.addresses.find((address) => address.isDefault)?.addressText ?? member.addresses[0]?.addressText ?? '',
        }}
        onClose={() => setIsMakingPartner(false)}
      />
    );

  return (
    <SidePanelShell title={member ? t(ROLE_LABEL[member.role]) : t('Details')} onClose={onClose}>
      {isLoading && <p className="text-[14px] font-medium text-muted">{t('Loading details...')}</p>}
      {isError && <p className="text-[14px] font-medium text-[#d64545]">{t('Could not load the details.')}</p>}
      {member && (
        <div>
          {/* Wrapping row: the due reminder's writing box opens on a line of its own under the name. */}
          <div className="flex flex-wrap items-center gap-[14px] pb-[16px]">
            <SupportAvatar name={member.name || member.mobileNumber} photo={member.profilePhoto} sizeClass="size-[64px]" isOnline={member.isOnline ?? false} />
            <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
              <p className="flex min-w-0 items-center gap-[6px] text-[18px] font-semibold tracking-[-0.36px] text-ink">
                <span className="truncate">{member.name || t('No name yet')}</span>
                {/* Beside the name: black tick = number verified by OTP, blue = paid verification too. */}
                <MemberVerifyTick isVerified={member.isVerified} isPayVerified={member.isPayVerified} isLoggedIn={member.isLoggedIn} size={18} />
                {/* And right of it, which kind of work they do: a laptop for Digital, a hammer for Home & Field. */}
                <MemberKindMark kind={member.partner?.kind} size={17} />
                <MemberKindMarks kinds={member.specialist?.kinds} size={17} />
              </p>
              {member.username && <p className="truncate text-[13px] font-medium text-muted">@{member.username}</p>}
              <StatusBadges status={member.status} isRestricted={member.isRestricted} />
              {member.partner?.isCompanyEmployee && <PermanentTag />}
              {member.partner?.partnerStatus && member.partner.partnerStatus !== 'ACTIVE' && (
                <span className="w-fit rounded-full bg-[#fde8e8] px-[8px] py-[2px] text-[12px] font-semibold text-[#d64545]">
                  {member.partner.partnerStatus === 'BANNED' ? t('Partner banned') : t('Partner blocked')}
                </span>
              )}
            </div>
            {/* Right of the name: this partner's money, and a reminder when they owe (staff who may handle dues). */}
            {member.partner && canManageDues && member.partner.walletBalance !== undefined && (
              <PartnerBalanceReminder staffId={adminId} partnerId={member.partner.id} walletBalance={member.partner.walletBalance} />
            )}
            {/* Right of the name: the partner form, prefilled with what is already known about them. */}
            {canMakePartner && (
              <button
                type="button"
                onClick={() => setIsMakingPartner(true)}
                className="h-[36px] shrink-0 cursor-pointer self-start rounded-[10px] border border-chip bg-white px-[12px] text-[13px] font-semibold text-ink hover:bg-surface"
              >
                {t('Switch to Partner')}
              </button>
            )}
          </div>

          <Section title={t('Contact')}>
            <Fact label={t('Phone')}><span className="inline-flex items-center gap-[2px]">{member.mobileNumber}<PhoneCopyButton number={member.mobileNumber} /></span></Fact>
            {member.email && <Fact label={t('Email')}>{member.email}</Fact>}
            {member.area && <Fact label={t('Area')}>{member.area}</Fact>}
            {member.addresses.map((address) => (
              <Fact key={address.addressText} label={address.isDefault ? t('Address (default)') : t('Address')}>{address.addressText}</Fact>
            ))}
            <Fact label={t('Joined')}>{formatDate(member.createdAt)}</Fact>
            <Fact label={t('Number verified')}>{member.isVerified ? 'Yes' : 'No'}</Fact>
          </Section>

          {/* The blue tick: an admin switches it on once the payment is in (no gateway for it yet). */}
          <MemberPayVerifiedControl
            adminId={adminId}
            memberId={member.id}
            isVerified={member.isVerified}
            isOn={Boolean(member.isPayVerified)}
            canChange={canSetCommission}
          />

          {member.partner && (
            <PartnerCommissionControl
              adminId={adminId}
              memberId={member.id}
              commissionRate={member.partner.commissionRate}
              commissionIsCustom={member.partner.commissionIsCustom}
              globalCommissionRate={member.partner.globalCommissionRate}
              ownOrderChargeRate={member.partner.ownOrderChargeRate}
              globalOwnOrderChargeRate={member.partner.globalOwnOrderChargeRate}
              canChange={canSetCommission}
            />
          )}
          {member.partner && (
            <PartnerDueLimitControl
              adminId={adminId}
              memberId={member.id}
              dueAmount={member.partner.dueAmount}
              dueLimit={member.partner.dueLimit}
              dueLimitIsCustom={member.partner.dueLimitIsCustom}
              globalDueLimit={member.partner.globalDueLimit}
              isCompanyEmployee={Boolean(member.partner.isCompanyEmployee)}
              canChange={canSetCommission}
            />
          )}
          {member.partner && (
            <PartnerAutoApproveControl adminId={adminId} memberId={member.id} isOn={Boolean(member.partner.autoApproveRequests)} canChange={canSetCommission} />
          )}
          {/* Admin only: Permanent, auto-verified, profile, areas, skills (docs/permanent-partners.md). */}
          {member.partner && canSetCommission && <PartnerSetupControl adminId={adminId} member={member} />}
          {/* The partner's level section is hidden (owner, 2026-12-07): levels work on the server as saved. */}
          {member.partner && canViewKyc && <PartnerKycSection adminId={adminId} memberId={member.id} canReview={canReviewKyc} />}
          {member.partner && <PartnerPunctualitySection adminId={adminId} partnerUserId={member.id} />}
          {member.partner && <PartnerSections partner={member.partner} adminId={adminId} partnerUserId={member.id} />}
          {member.specialist && <SpecialistPartnerControl adminId={adminId} specialist={member.specialist} canChange={canManageSpecialists} />}
          {member.specialist && (
            <Section title={`Client reviews · ${member.specialist.reviews.length}`}>
              <ModeratedReviewList reviews={member.specialist.reviews} />
            </Section>
          )}
          {member.client && <ClientSections client={member.client} />}

          <MemberActions member={member} partnerStatus={member.partner?.partnerStatus} canBan={canBanMembers} isBusy={moderate.isPending} onAct={(action, reason) => moderate.mutate({ action, reason })} />

          {member.moderationLog.length > 0 && (
            <Section title={t('History')}>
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
