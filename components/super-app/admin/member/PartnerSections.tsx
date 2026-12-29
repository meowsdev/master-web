import { formatTaka } from '@/components/modals/place-order/format-taka';
import { useState } from 'react';
import { useRemovePartnerSpecialist } from '@/hooks/useAdminMember';
import { StaffAddSpecialistForm } from './StaffAddSpecialistForm';
import { useDecideDueCash, usePartnerDuePayments } from '@/hooks/useDueCash';
import { DuePaymentHistory } from '../../partner/earnings/DuePaymentHistory';
import { MemberDetails } from '@/types/admin-member.types';
import type { PartnerLevel } from '@/types/partner-earnings.types';
import { LEVEL_LABEL } from '../../partner/earnings/earnings-format';
import { Fact, OrderCounts, Section, StatusBadges, formatDate } from './MemberParts';
import { ModeratedReviewList } from './ModeratedReviewList';
import { useT } from '@/lib/i18n';

/* A partner: business info, standing, areas, and the specialists who work under them. */
export function PartnerSections({
  partner,
  adminId,
  partnerUserId,
}: {
  partner: NonNullable<MemberDetails['partner']>;
  adminId: string;
  /** The partner's user id: every office staff may add a specialist to their team or take one out (owner, 2026-12-09). */
  partnerUserId: string;
}) {
  const t = useT();
  const removeSpecialist = useRemovePartnerSpecialist(adminId, partnerUserId);
  const [isAdding, setIsAdding] = useState(false);
  // What they paid the company for their due, online and in cash (owner, 2026-12-09).
  const { data: duePayments = [] } = usePartnerDuePayments(adminId, partnerUserId);
  const decideCash = useDecideDueCash(adminId, null);
  const askRemove = (profileId: string, name: string) => {
    if (window.confirm(`Remove ${name} from this partner's team? The account stays; they are just no longer under this partner.`)) removeSpecialist.mutate(profileId);
  };
  return (
    <>
      <Section title={t('Partner')}>
        {partner.companyName && <Fact label={t('Company')}>{partner.companyName}</Fact>}
        <Fact label={t('Level')}>{t(LEVEL_LABEL[partner.level as PartnerLevel] ?? partner.level)}</Fact>
        <Fact label={t('Rating')}>{partner.rating > 0 ? `★ ${partner.rating.toFixed(1)}` : t('New')}</Fact>
        <Fact label={t('Experience')}>{partner.experienceYears} {t('year(s)')}</Fact>
        <Fact label="KYC">{t(partner.kyc?.status ?? 'Not submitted')}</Fact>
        <Fact label={t('Services enabled')}>{partner.skillCount}</Fact>
        <Fact label={t('Takes orders')}>{partner.isAvailable ? t('Yes') : t('No')}</Fact>
        {partner.isBlockedForNegative && <Fact label={t('Wallet')}>{t('Blocked (negative balance)')}</Fact>}
        {partner.dueAmount > 0 && <Fact label={t('Owes the platform')}><span className="text-[#d64545]">{formatTaka(partner.dueAmount)}</span></Fact>}
        {partner.bio && <p className="mt-[8px] text-[14px] font-medium leading-relaxed text-ink">{partner.bio}</p>}
      </Section>

      {duePayments.length > 0 && (
        <Section title={`Payment history (dues paid) · ${duePayments.length}`}>
          <DuePaymentHistory payments={duePayments} onDecide={(id, isReceived) => decideCash.mutate({ id, isReceived })} isDeciding={decideCash.isPending} />
        </Section>
      )}
      <Section title={`Orders · ${partner.totalCompletedOrders} completed`}>
        <OrderCounts byStatus={partner.ordersByStatus} />
      </Section>

      <Section title={`Client reviews · ${partner.reviews.length}`}>
        <ModeratedReviewList reviews={partner.reviews} />
      </Section>

      {/* A digital partner is not asked where they travel: the orders are delivered online (owner, 2026-12-29). */}
      <Section title={t('Areas served')}>
        {partner.kind === 'DIGITAL' ? (
          <p className="text-[14px] font-medium text-muted">{t('A digital partner works online, so no area is needed: orders reach them from anywhere.')}</p>
        ) : partner.areas.length === 0 ? (
          <p className="text-[14px] font-medium text-[#d64545]">{t('No area chosen: this partner gets no new orders.')}</p>
        ) : (
          <p className="flex flex-wrap gap-[6px]">
            {partner.areas.map((area) => (
              <span key={area.upazilaId} className="rounded-full bg-surface px-[10px] py-[3px] text-[12px] font-semibold text-ink">{area.name ?? area.upazilaId}</span>
            ))}
          </p>
        )}
      </Section>

      <Section title={`Specialists · ${partner.specialists.length}`}>
        {/* A permanent (company) partner works alone, so no Add there. */}
        {!partner.isCompanyEmployee &&
          (isAdding ? (
            <StaffAddSpecialistForm adminId={adminId} partnerUserId={partnerUserId} onClose={() => setIsAdding(false)} />
          ) : (
            <button
              type="button"
              onClick={() => setIsAdding(true)}
              className="mb-[10px] h-[40px] w-full cursor-pointer rounded-[10px] border border-chip bg-white text-[14px] font-semibold text-ink"
            >
              + Add a specialist
            </button>
          ))}
        {partner.specialists.length === 0 && <p className="text-[14px] font-medium text-muted">{t('No specialists yet.')}</p>}
        <ul className="flex flex-col gap-[10px]">
          {partner.specialists.map((specialist) => (
            <li key={specialist.id} className="rounded-[10px] bg-surface p-[10px]">
              <div className="flex items-center justify-between gap-[8px]">
                <p className="truncate text-[14px] font-semibold text-ink">
                  {specialist.name || t('Unnamed')}
                  {specialist.username && <span className="font-medium text-muted"> @{specialist.username}</span>}
                </p>
                <span className="flex shrink-0 items-center gap-[8px]">
                  <StatusBadges status={specialist.status} isRestricted={false} />
                  {specialist.profileId && (
                    <button
                      type="button"
                      disabled={removeSpecialist.isPending}
                      onClick={() => askRemove(specialist.profileId!, specialist.name || specialist.mobileNumber)}
                      className="cursor-pointer text-[12px] font-semibold text-[#d64545] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {t('Remove')}
                    </button>
                  )}
                </span>
              </div>
              <p className="mt-[2px] text-[13px] font-medium text-muted">{specialist.mobileNumber}</p>
              <p className="text-[12px] font-medium text-muted">Last login: {specialist.lastLoginAt ? formatDate(specialist.lastLoginAt) : 'never'}</p>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
